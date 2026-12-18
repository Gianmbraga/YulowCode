import { randomUUID } from 'node:crypto';
import { criarRegistroDeAcoes } from './acoes.js';
import { guardarAnexos, isBinario, lerAnexo } from './anexos.js';
import { responderPedido } from './aprovacoes.js';
import { conversar, existeSessao } from './chat.js';
import { apagarConversa, lerConversa, listarConversas, moverConversa, salvarTurno } from './conversas.js';
import { isPedidoDaPagina, lerCorpo, responderErro, responderJson } from './http.js';
import { getProjeto, lerNotas } from './projetos.js';
import { juntarHistorico, lerPergunta, montarPrompt } from './prompt.js';
import { encaminharProjetos } from './rotasProjetos.js';

const ROTA_CONVERSA = /^\/api\/conversas\/([^/]+)$/;
const ROTA_ANEXO = /^\/api\/anexos\/([^/]+)$/;
const ROTA_APROVACAO = /^\/api\/aprovacoes\/([^/]+)$/;
// Imagens e PDFs vêm em base64 no mesmo pedido; as outras rotas continuam com o limite pequeno.
const TAMANHO_MAXIMO_CHAT = 40 * 1024 * 1024;

// Se a sessão do Claude sumiu, a conversa segue numa sessão nova levando o histórico salvo.
const prepararEnvio = async ({ conversa, prompt }) => {
    if (!conversa) return { prompt, sessionId: undefined };
    if (await existeSessao(conversa.sessionId)) return { prompt, sessionId: conversa.sessionId };
    return { prompt: juntarHistorico({ mensagens: conversa.mensagens, prompt }), sessionId: undefined };
};

// A conversa fica no projeto em que nasceu; o projeto do pedido só vale para uma conversa nova.
const getContextoDoProjeto = async ({ conversa, projetoId }) => {
    const projeto = await getProjeto(conversa ? conversa.projetoId : projetoId);
    return projeto && { ...projeto, notas: await lerNotas(projeto) };
};

const postChat = async (req, res) => {
    const pedido = await lerCorpo(req, TAMANHO_MAXIMO_CHAT);
    if (!pedido) return responderErro(res, 400, 'Não consegui ler a mensagem. Os anexos podem estar grandes demais.');

    const pergunta = lerPergunta(pedido);
    const prompt = montarPrompt(pergunta);
    if (!prompt) return responderErro(res, 400, 'Escreva uma mensagem.');

    const conversa = await lerConversa(pedido.conversaId);
    const id = conversa?.id ?? randomUUID();
    const projeto = await getContextoDoProjeto({ conversa, projetoId: pedido.projetoId });
    const envio = await prepararEnvio({ conversa, prompt });

    const abortController = new AbortController();
    res.on('close', () => abortController.abort());
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' });
    const registro = criarRegistroDeAcoes();
    const enviar = (evento) => {
        registro.registrar(evento);
        // Depois do Parar a página já fechou o pedido; o registro continua, a escrita não.
        if (!res.destroyed && !res.writableEnded) res.write(`${JSON.stringify(evento)}\n`);
    };
    enviar({ tipo: 'conversa', id });

    let sessionId = envio.sessionId;
    let resposta = '';
    try {
        for await (const evento of conversar({
            ...envio,
            arquivos: pergunta.anexos.filter(isBinario),
            conversaId: id,
            projeto,
            isEdicaoAutomatica: pedido.isEdicaoAutomatica === true,
            onEvento: enviar,
            abortController,
        })) {
            if (evento.tipo === 'sessao') sessionId = evento.sessionId;
            if (evento.tipo === 'texto') resposta += evento.texto;
            if (evento.tipo !== 'sessao') enviar(evento);
        }
    } catch (erro) {
        if (!abortController.signal.aborted) {
            console.error(erro);
            enviar({ tipo: 'erro', mensagem: 'Não consegui falar com o Claude. Veja o terminal para mais detalhes.' });
        }
    }

    // O que ela fez no computador fica na conversa: aparece no histórico e entra na busca.
    const acoes = registro.getAcoes();
    if (acoes.length) enviar({ tipo: 'acoes', acoes });

    // Sem sessão o Claude nem chegou a começar: não há o que retomar depois.
    if (sessionId) await salvarPergunta({ id, sessionId, projetoId: projeto?.id, pergunta, resposta, acoes }).catch(console.error);
    res.end();
};

const salvarPergunta = async ({ pergunta, ...turno }) => {
    const anexos = await guardarAnexos(pergunta.anexos);
    await salvarTurno({ ...turno, pergunta: { ...pergunta, anexos } });
};

// O clique em Aplicar ou Recusar no cartão de uma alteração de arquivo.
const postAprovacao = async (req, res, id) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, 'Não consegui ler o pedido.');
    const isRespondido = responderPedido(id, corpo.isAceita === true);
    if (!isRespondido) return responderErro(res, 404, 'Essa alteração já foi decidida ou expirou.');
    return responderJson(res, 200, { id });
};

const getAnexo = async (res, arquivo) => {
    const anexo = await lerAnexo(arquivo);
    if (!anexo) return responderErro(res, 404, 'Esse anexo não existe mais.');
    res.writeHead(200, { 'Content-Type': anexo.mediaType, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    return res.end(anexo.conteudo);
};

const getConversa = async (res, id) => {
    const conversa = await lerConversa(id);
    if (!conversa) return responderErro(res, 404, 'Essa conversa não existe mais.');
    const { id: conversaId, titulo, atualizadaEm, mensagens, projetoId = null } = conversa;
    return responderJson(res, 200, { id: conversaId, titulo, atualizadaEm, mensagens, projetoId });
};

const putConversa = async (req, res, id) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, 'Não consegui ler o pedido.');
    const projetoId = corpo.projetoId ?? null;
    if (projetoId && !(await getProjeto(projetoId))) return responderErro(res, 404, 'Esse projeto não existe mais.');

    const movida = await moverConversa(id, projetoId);
    if (!movida) return responderErro(res, 404, 'Essa conversa não existe mais.');
    return responderJson(res, 200, { id, projetoId });
};

const deleteConversa = async (res, id) => {
    await apagarConversa(id);
    return responderJson(res, 200, { id });
};

const encaminhar = async (req, res) => {
    const { pathname } = new URL(req.url, 'http://local');
    if (req.method === 'POST' && pathname === '/api/chat') return postChat(req, res);
    if (req.method === 'GET' && pathname === '/api/conversas') return responderJson(res, 200, await listarConversas());
    if (await encaminharProjetos(req, res, pathname)) return undefined;

    const [, aprovacao] = pathname.match(ROTA_APROVACAO) ?? [];
    if (aprovacao && req.method === 'POST') return postAprovacao(req, res, aprovacao);

    const [, arquivo] = pathname.match(ROTA_ANEXO) ?? [];
    if (arquivo && req.method === 'GET') return getAnexo(res, arquivo);

    const [, id] = pathname.match(ROTA_CONVERSA) ?? [];
    if (id && req.method === 'GET') return getConversa(res, id);
    if (id && req.method === 'PUT') return putConversa(req, res, id);
    if (id && req.method === 'DELETE') return deleteConversa(res, id);
    return responderErro(res, 404, 'Não encontrei esse endereço.');
};

/** Atende tudo que começa com /api. */
export const atenderApi = async (req, res) => {
    if (!isPedidoDaPagina(req)) return responderErro(res, 403, 'Acesso negado.');
    try {
        await encaminhar(req, res);
    } catch (erro) {
        console.error(erro);
        if (!res.headersSent) responderErro(res, 500, 'Algo deu errado no servidor. Veja o terminal.');
    }
};
