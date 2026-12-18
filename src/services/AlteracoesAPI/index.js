import { postJson } from '../BaseAPI';

export const alteracoesAPI = {
    /** Aplicar (true) ou recusar (false) a alteração de arquivo que a Yulow está esperando. */
    postResposta: (id, isAceita) => postJson(`/aprovacoes/${encodeURIComponent(id)}`, { isAceita }),
};
