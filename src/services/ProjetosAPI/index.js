import { deleteJson, getJson, postJson, putJson } from '../BaseAPI';

const getUrl = (id) => `/projetos/${encodeURIComponent(id)}`;

export const projetosAPI = {
    getProjetos: () => getJson('/projetos'),
    getProjeto: (id) => getJson(getUrl(id)),
    postProjeto: (nome) => postJson('/projetos', { nome }),
    putProjeto: (id, { nome, notas }) => putJson(getUrl(id), { nome, notas }),
    deleteProjeto: (id) => deleteJson(getUrl(id)),
    postAnotacao: (id, texto) => postJson(`${getUrl(id)}/anotacoes`, { texto }),
};
