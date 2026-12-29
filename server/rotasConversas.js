import { simplificar } from './conhecimento.js';
import { apagarConversa, lerConversa, lerTodasConversas, listarConversas, moverConversa, renomearConversa, TAMANHO_MAXIMO_TITULO } from './conversas.js';
import { lerCorpo, responderErro, responderJson } from './http.js';
import { formatarHistorico } from './prompt.js';
import { getProjeto } from './projetos.js';

const ROTA_CONVERSA = /^\/api\/conversas\/([^/]+)$/;
const MARGEM_TRECHO = 60;
const LIMITE_RESULTADOS = 50;

const getTermos = (busca) => [...new Set(simplificar(busca).split(/\s+/).filter(Boolean))];

const getTrecho = (texto, posicao) => {
    const inicio = Math.max(0, posicao - MARGEM_TRECHO);
    const trecho = texto.slice(inicio, posicao + MARGEM_TRECHO).replace(/\s+/g, ' ').trim();
    return `${inicio > 0 ? '…' : ''}${trecho}…`;
};

/**
 * Conversas em que todas as palavras aparecem, no título ou nas mensagens, com um trecho de onde a
 * primeira apareceu. É a mesma lista da tela: a busca da Yulow continua em memoria.js.
 */
const buscarConversas = async (busca) => {
    const termos = getTermos(busca);
    if (!termos.length) return listarConversas();
    const achadas = (await lerTodasConversas()).flatMap(({ id, titulo, atualizadaEm, projetoId = null, mensagens }) => {
        const texto = formatarHistorico(mensagens, { isComAnexos: true });
        // simplificar troca letra por letra, então as posições batem com o texto original.
        const simples = simplificar(`${titulo}\n${texto}`);
        if (!termos.every((termo) => simples.includes(termo))) return [];
        const posicao = simples.indexOf(termos[0], titulo.length + 1);
        const trecho = posicao > titulo.length ? getTrecho(`${titulo}\n${texto}`, posicao) : null;
        return [{ id, titulo, atualizadaEm, projetoId, trecho }];
    });
    return achadas.slice(0, LIMITE_RESULTADOS);
};

const getConversa = async (res, id) => {
    const conversa = await lerConversa(id);
    if (!conversa) return responderErro(res, 404, 'Essa conversa não existe mais.');
    const { id: conversaId, titulo, atualizadaEm, mensagens, projetoId = null } = conversa;
    return responderJson(res, 200, { id: conversaId, titulo, atualizadaEm, mensagens, projetoId });
};

const limparTitulo = (titulo) => (typeof titulo === 'string' ? titulo.replace(/\s+/g, ' ').trim() : '');

const renomear = async (res, id, titulo) => {
    const limpo = limparTitulo(titulo);
    if (!limpo) return responderErro(res, 400, 'O título não pode ficar vazio.');
    if (limpo.length > TAMANHO_MAXIMO_TITULO) return responderErro(res, 400, `O título pode ter até ${TAMANHO_MAXIMO_TITULO} letras.`);
    const renomeada = await renomearConversa(id, limpo);
    if (!renomeada) return responderErro(res, 404, 'Essa conversa não existe mais.');
    return responderJson(res, 200, { id, titulo: limpo });
};

const mover = async (res, id, projetoId) => {
    if (projetoId && !(await getProjeto(projetoId))) return responderErro(res, 404, 'Esse projeto não existe mais.');
    const movida = await moverConversa(id, projetoId);
    if (!movida) return responderErro(res, 404, 'Essa conversa não existe mais.');
    return responderJson(res, 200, { id, projetoId });
};

// O mesmo PUT renomeia ou move, conforme o que vier no corpo.
const putConversa = async (req, res, id) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, 'Não consegui ler o pedido.');
    if ('titulo' in corpo) return renomear(res, id, corpo.titulo);
    return mover(res, id, corpo.projetoId ?? null);
};

const deleteConversa = async (res, id) => {
    await apagarConversa(id);
    return responderJson(res, 200, { id });
};

/** Endereços /api/conversas. Devolve false quando o endereço não é dele. */
export const encaminharConversas = async (req, res, url) => {
    if (req.method === 'GET' && url.pathname === '/api/conversas') {
        await responderJson(res, 200, await buscarConversas(url.searchParams.get('busca') ?? ''));
        return true;
    }
    const [, id] = url.pathname.match(ROTA_CONVERSA) ?? [];
    if (!id) return false;
    if (req.method === 'GET') await getConversa(res, id);
    else if (req.method === 'PUT') await putConversa(req, res, id);
    else if (req.method === 'DELETE') await deleteConversa(res, id);
    else return false;
    return true;
};
