import { getJson, postJson } from '../BaseAPI';

export const servidoresAPI = {
    getLista: () => getJson('/servidores'),
    getLog: (id) => getJson(`/servidores/${id}/log`),
    postParar: (id) => postJson(`/servidores/${id}/parar`, {}),
};
