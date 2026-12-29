import { chromium } from 'playwright-core';

const LARGURA = 1280;
const ALTURA = 800;
const TEMPO_PARA_ABRIR_MS = 20_000;
// Depois do "load", as telas feitas em React e afins ainda montam: espera um pouco antes do print.
const TEMPO_PARA_MONTAR_MS = 1500;
const MAXIMO_MENSAGENS = 30;
const TAMANHO_MENSAGEM = 400;

const HOSTS_LOCAIS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const isLocal = (endereco) => {
    try {
        return HOSTS_LOCAIS.has(new URL(endereco).hostname);
    } catch {
        return false;
    }
};

const cortar = (texto) => (texto.length > TAMANHO_MENSAGEM ? `${texto.slice(0, TAMANHO_MENSAGEM)}...` : texto);

// Guarda só as primeiras, para um erro repetido em laço não encher a resposta.
const criarLista = () => {
    const itens = [];
    let total = 0;
    return {
        adicionar: (texto) => {
            total += 1;
            if (itens.length < MAXIMO_MENSAGENS) itens.push(cortar(texto));
        },
        getItens: () => itens,
        getTotal: () => total,
    };
};

/**
 * Só o próprio computador: pedidos da página para a internet são bloqueados, para ela não mandar nada para
 * fora nem carregar script de outro lugar. Conta o que foi bloqueado, para a Yulow saber que faltou algo.
 */
const bloquearInternet = async (contexto, bloqueados) => {
    await contexto.route('**/*', (rota) => {
        if (isLocal(rota.request().url())) return rota.continue();
        bloqueados.adicionar(rota.request().url());
        return rota.abort('blockedbyclient');
    });
    await contexto.routeWebSocket(/.*/, (socket) => {
        if (isLocal(socket.url())) return socket.connectToServer();
        bloqueados.adicionar(socket.url());
        return socket.close();
    });
};

// O que o bloqueio da internet barrou já vai na lista de bloqueados: não repete como erro.
const isBloqueio = (texto = '') => texto.includes('ERR_BLOCKED_BY_CLIENT');

const ouvirPagina = (pagina, { console: mensagens, erros, falhas }) => {
    pagina.on('console', (mensagem) => {
        const isProblema = mensagem.type() === 'error' || mensagem.type() === 'warning';
        if (isProblema && !isBloqueio(mensagem.text())) mensagens.adicionar(`[${mensagem.type()}] ${mensagem.text()}`);
    });
    pagina.on('pageerror', (erro) => erros.adicionar(erro.message));
    pagina.on('requestfailed', (pedido) => {
        if (!isBloqueio(pedido.failure()?.errorText)) falhas.adicionar(`${pedido.url()}: ${pedido.failure()?.errorText}`);
    });
    pagina.on('response', (resposta) => {
        if (resposta.status() >= 400) falhas.adicionar(`${resposta.url()}: ${resposta.status()}`);
    });
};

export const abrirEdge = () => chromium.launch({ channel: 'msedge', headless: true }).catch(() => null);

/**
 * Abre o endereço no Edge do Windows, sem janela, e devolve { imagem, titulo, status, endereco, console, erros,
 * falhas, bloqueados } com o print da tela e o que a página reclamou. Só para endereços do próprio computador.
 */
export const verPagina = async ({ endereco, isPaginaInteira = false, signal }) => {
    if (!isLocal(endereco)) return { erro: 'Só abro páginas do próprio computador (localhost).' };
    const navegador = await abrirEdge();
    if (!navegador) return { erro: 'Não consegui abrir o Microsoft Edge. Ele está instalado?' };
    const fechar = () => navegador.close().catch(() => {});
    signal?.addEventListener('abort', fechar, { once: true });

    try {
        // Sem service worker: ele poderia fazer pedidos que não passam pelo bloqueio acima.
        const contexto = await navegador.newContext({ viewport: { width: LARGURA, height: ALTURA }, serviceWorkers: 'block', acceptDownloads: false });
        const listas = { console: criarLista(), erros: criarLista(), falhas: criarLista(), bloqueados: criarLista() };
        await bloquearInternet(contexto, listas.bloqueados);
        const pagina = await contexto.newPage();
        // Daqui em diante, toda página nova é uma janela que a página tentou abrir: fecha na hora.
        contexto.on('page', (nova) => nova.close().catch(() => {}));
        ouvirPagina(pagina, listas);

        const resposta = await pagina.goto(endereco, { waitUntil: 'load', timeout: TEMPO_PARA_ABRIR_MS });
        await pagina.waitForTimeout(TEMPO_PARA_MONTAR_MS);
        const print = await pagina.screenshot({ type: 'jpeg', quality: 75, fullPage: isPaginaInteira });
        return {
            imagem: { data: print.toString('base64'), mimeType: 'image/jpeg' },
            titulo: await pagina.title(),
            status: resposta?.status() ?? null,
            endereco: pagina.url(),
            ...Object.fromEntries(Object.entries(listas).map(([nome, lista]) => [nome, { itens: lista.getItens(), total: lista.getTotal() }])),
        };
    } catch (erro) {
        if (signal?.aborted) return { erro: 'A conversa foi interrompida.' };
        return { erro: erro.name === 'TimeoutError' ? 'A página não terminou de carregar em 20 segundos.' : `Não consegui abrir a página: ${erro.message.split('\n')[0]}` };
    } finally {
        signal?.removeEventListener('abort', fechar);
        await fechar();
    }
};
