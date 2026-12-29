import { responderPedido } from './aprovacoes.js';
import { marcarDesfeita } from './conversas.js';
import { desfazer } from './desfazer.js';
import { lerCorpo, responderErro, responderJson } from './http.js';

const ROTA_APROVACAO = /^\/api\/aprovacoes\/([^/]+)$/;
const ROTA_DESFAZER = /^\/api\/acoes\/([^/]+)\/desfazer$/;

// O clique em Aplicar ou Recusar no cartão de uma ação no computador.
const postAprovacao = async (req, res, id) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, 'Não consegui ler o pedido.');
    const isRespondido = responderPedido(id, corpo.isAceita === true);
    if (!isRespondido) return responderErro(res, 404, 'Essa alteração já foi decidida ou expirou.');
    return responderJson(res, 200, { id });
};

// O clique em Desfazer: volta o arquivo e avisa a Yulow na próxima pergunta da conversa.
const postDesfazer = async (req, res, id) => {
    const corpo = await lerCorpo(req);
    if (!corpo) return responderErro(res, 400, 'Não consegui ler o pedido.');
    const { erro, descricao } = await desfazer(id);
    if (erro) return responderErro(res, 409, erro);
    await marcarDesfeita({ conversaId: corpo.conversaId, acaoId: id, aviso: descricao }).catch(console.error);
    return responderJson(res, 200, { id });
};

/** Atende as rotas de aprovar e desfazer ações. Devolve false quando o endereço não é delas. */
export const encaminharAcoes = async (req, res, pathname) => {
    if (req.method !== 'POST') return false;
    const [, aprovacao] = pathname.match(ROTA_APROVACAO) ?? [];
    if (aprovacao) {
        await postAprovacao(req, res, aprovacao);
        return true;
    }
    const [, acao] = pathname.match(ROTA_DESFAZER) ?? [];
    if (!acao) return false;
    await postDesfazer(req, res, acao);
    return true;
};
