import { deleteJson, getJson, putJson } from '../BaseAPI';

const getUrl = (id) => `/conversas/${encodeURIComponent(id)}`;

export const conversasAPI = {
    getConversas: () => getJson('/conversas'),
    getConversa: (id) => getJson(getUrl(id)),
    putConversa: (id, { projetoId }) => putJson(getUrl(id), { projetoId }),
    deleteConversa: (id) => deleteJson(getUrl(id)),
};
