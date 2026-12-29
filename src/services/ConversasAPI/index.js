import { deleteJson, getJson, putJson } from '../BaseAPI';

const getUrl = (id) => `/conversas/${encodeURIComponent(id)}`;

export const conversasAPI = {
    // Com busca, só as conversas em que todas as palavras aparecem, no título ou nas mensagens.
    getConversas: (busca = '') => getJson(busca ? `/conversas?busca=${encodeURIComponent(busca)}` : '/conversas'),
    getConversa: (id) => getJson(getUrl(id)),
    putConversa: (id, { projetoId }) => putJson(getUrl(id), { projetoId }),
    putTitulo: (id, titulo) => putJson(getUrl(id), { titulo }),
    deleteConversa: (id) => deleteJson(getUrl(id)),
};
