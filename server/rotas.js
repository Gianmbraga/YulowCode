import { randomUUID } from 'node:crypto';
import { criarRegistroDeAcoes } from './acoes.js';
import { guardarAnexos, lerAnexo } from './anexos.js';
import { conversar } from './chat.js';
import { lerConversa, salvarTurno } from './conversas.js';
import { isPedidoDaPagina, lerCorpo, responderErro, responderJson } from './http.js';
import { getProjeto, lerNotas } from './projetos.js';
import { lerPedidoDeChat } from './envio.js';
import { converterAnexo } from './documentos.js';
import { gravarInstrucoes, lerInstrucoes, TAMANHO_INSTRUCOES } from './instrucoes.js';
import { escolherModelo, listarModelos } from './modelos.js';
import { encaminharAcoes } from './rotasAcoes.js';
import { encaminharConversas } from './rotasConversas.js';
import { encaminharProjetos } from './rotasProjetos.js';
import { encaminharServidores } from './rotasServidores.js';

const ROTA_ANEXO = /^\/api\/anexos\/([^/]+)$/;
// Imagens e PDFs vêm em base64 no mesmo pedido; as outras rotas continuam com o limite pequeno.
const TAMANHO_MAXIMO_CHAT = 40 * 1024 * 1024;
// Um documento de até 20 MB, em base64.
const TAMANHO_MAXIMO_DOCUMENTO = 28 * 1024 * 1024;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

// A conversa fica no projeto em que nasceu; o projeto do pedido só vale para uma conversa nova.
const getContextoDoProjeto = async ({ conversa, projetoId }) => {
    const projeto = await getProjeto(conversa ? conversa.projetoId : projetoId);
    return projeto && { ...projeto, notas: await lerNotas(projeto) };
};

const postChat = async (req, res) => {
    const pedido = await lerCorpo(req, TAMANHO_MAXIMO_CHAT);
    if (!pedido) return responderErro(res, 400, 'Não consegui ler a mensagem. Os anexos podem estar grandes demais.');

    const conversa = await lerConversa(pedido.conversaId);
    const { pergunta, arquivos, manterAte, envio, erro } = await lerPedidoDeChat({ pedido, conversa });
    if (erro) return responderErro(res, 400, erro);

    const id = conversa?.id ?? randomUUID();
    const projeto = await getContextoDoProjeto({ conversa, projetoId: pedido.projetoId });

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
    let ponto = null;
    let isUsouInternet = false;
    try {
        for await (const evento of conversar({
            ...envio,
            arquivos,
            ...(await escolherModelo(pedido)),
            conversaId: id,
            projeto,
            isEdicaoAutomatica: pedido.isEdicaoAutomatica === true,
            onEvento: enviar,
            abortController,
        })) {
            if (evento.tipo === 'sessao') sessionId = evento.sessionId;
            if (evento.tipo === 'ponto') ponto = evento.uuid;
            if (evento.tipo === 'internet') isUsouInternet = true;
            if (evento.tipo === 'texto') resposta += evento.texto;
            if (evento.tipo !== 'sessao' && evento.tipo !== 'ponto') enviar(evento);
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
    if (sessionId) await salvarPergunta({ id, sessionId, projetoId: projeto?.id, pergunta, resposta, acoes, ponto, manterAte, isUsouInternet }).catch(console.error);
    res.end();
};

const salvarPergunta = async ({ pergunta, ...turno }) => {
    const anexos = await guardarAnexos(pergunta.anexos);
    await salvarTurno({ ...turno, pergunta: { ...pergunta, anexos } });
};

const getAnexo = async (res, arquivo) => {
    const anexo = await lerAnexo(arquivo);
    if (!anexo) return responderErro(res, 404, 'Esse anexo não existe mais.');
    res.writeHead(200, { 'Content-Type': anexo.mediaType, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    return res.end(anexo.conteudo);
};

// Só converte e devolve o texto: nada é gravado, e o arquivo some da memória com o pedido.
const postTextoDoDocumento = async (req, res) => {
    const corpo = await lerCorpo(req, TAMANHO_MAXIMO_DOCUMENTO);
    const { nome, dados } = corpo ?? {};
    if (typeof nome !== 'string' || typeof dados !== 'string' || !BASE64.test(dados)) return responderErro(res, 400, 'Não consegui ler o documento.');
    const { texto, erro } = await converterAnexo({ nome: nome.slice(0, 200), conteudo: Buffer.from(dados, 'base64') });
    if (erro) return responderErro(res, 400, erro);
    return responderJson(res, 200, { texto });
};

const putInstrucoes = async (req, res) => {
    const texto = (await lerCorpo(req))?.texto;
    if (typeof texto !== 'string') return responderErro(res, 400, 'Não consegui ler o pedido.');
    if (texto.length > TAMANHO_INSTRUCOES) return responderErro(res, 400, `As instruções podem ter até ${TAMANHO_INSTRUCOES.toLocaleString('pt-BR')} letras.`);
    await gravarInstrucoes(texto);
    return responderJson(res, 200, { texto });
};

const encaminhar = async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const { pathname } = url;
    if (req.method === 'POST' && pathname === '/api/chat') return postChat(req, res);
    if (req.method === 'GET' && pathname === '/api/modelos') return responderJson(res, 200, await listarModelos());
    if (req.method === 'GET' && pathname === '/api/instrucoes') return responderJson(res, 200, { texto: await lerInstrucoes() });
    if (req.method === 'PUT' && pathname === '/api/instrucoes') return putInstrucoes(req, res);
    if (req.method === 'POST' && pathname === '/api/documentos/texto') return postTextoDoDocumento(req, res);
    if (await encaminharProjetos(req, res, pathname)) return undefined;

    if (await encaminharAcoes(req, res, pathname)) return undefined;
    if (await encaminharServidores(req, res, pathname)) return undefined;
    if (await encaminharConversas(req, res, url)) return undefined;

    const [, arquivo] = pathname.match(ROTA_ANEXO) ?? [];
    if (arquivo && req.method === 'GET') return getAnexo(res, arquivo);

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
