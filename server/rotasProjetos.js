import { FORMATO_ID } from './conversas.js';
import { lerCorpo, responderErro, responderJson } from './http.js';
import { anotar, apagarProjeto, atualizarProjeto, criarProjeto, getProjeto, lerNotas, lerProjetos, limparNome, TAMANHO_NOTAS } from './projetos.js';

const ROTA_PROJETO = /^\/api\/projetos\/([^/]+)(\/anotacoes)?$/;
const ERRO_LEITURA = 'Não consegui ler o pedido.';

const getProjetos = async (res) => responderJson(res, 200, await lerProjetos());

const postProjeto = async (req, res) => {
    const nome = limparNome((await lerCorpo(req))?.nome);
    if (!nome) return responderErro(res, 400, 'Dê um nome ao projeto.');
    return responderJson(res, 201, await criarProjeto(nome));
};

const getProjetoComNotas = async (res, projeto) => responderJson(res, 200, { ...projeto, notas: await lerNotas(projeto) });

const putProjeto = async (req, res, projeto) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, ERRO_LEITURA);
    const isNotasValidas = corpo.notas === undefined || (typeof corpo.notas === 'string' && corpo.notas.length <= TAMANHO_NOTAS);
    if (!isNotasValidas) return responderErro(res, 400, 'As notas passam do tamanho máximo.');
    const atualizado = await atualizarProjeto(projeto, { nome: limparNome(corpo.nome), notas: corpo.notas });
    return getProjetoComNotas(res, atualizado);
};

const deleteProjeto = async (res, projeto) => {
    await apagarProjeto(projeto);
    return responderJson(res, 200, { id: projeto.id });
};

// Só grava porque o usuário clicou em Anotar: o Claude apenas sugere o texto.
const postAnotacao = async (req, res, projeto) => {
    const texto = (await lerCorpo(req))?.texto;
    if (typeof texto !== 'string' || !texto.trim()) return responderErro(res, 400, ERRO_LEITURA);
    await anotar(projeto, texto);
    return responderJson(res, 201, { id: projeto.id });
};

const tratarProjeto = async ({ req, res, id, isAnotacao }) => {
    const projeto = FORMATO_ID.test(id) ? await getProjeto(id) : null;
    if (!projeto) return responderErro(res, 404, 'Esse projeto não existe mais.');
    if (isAnotacao) return req.method === 'POST' ? postAnotacao(req, res, projeto) : responderErro(res, 404, 'Não encontrei esse endereço.');
    if (req.method === 'GET') return getProjetoComNotas(res, projeto);
    if (req.method === 'PUT') return putProjeto(req, res, projeto);
    if (req.method === 'DELETE') return deleteProjeto(res, projeto);
    return responderErro(res, 404, 'Não encontrei esse endereço.');
};

const tratarLista = async (req, res) => {
    if (req.method === 'GET') return getProjetos(res);
    if (req.method === 'POST') return postProjeto(req, res);
    return responderErro(res, 404, 'Não encontrei esse endereço.');
};

/** Atende /api/projetos. Devolve false quando o endereço é de outra área. */
export const encaminharProjetos = async (req, res, pathname) => {
    if (pathname === '/api/projetos') {
        await tratarLista(req, res);
        return true;
    }

    const [, id, anotacoes] = pathname.match(ROTA_PROJETO) ?? [];
    if (!id) return false;
    await tratarProjeto({ req, res, id, isAnotacao: Boolean(anotacoes) });
    return true;
};
