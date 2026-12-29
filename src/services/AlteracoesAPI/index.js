import { postJson } from '../BaseAPI';

export const alteracoesAPI = {
    /** Aplicar (true) ou recusar (false) a alteração de arquivo que a Yulow está esperando. */
    postResposta: (id, isAceita) => postJson(`/aprovacoes/${encodeURIComponent(id)}`, { isAceita }),
    /** Volta o arquivo como era antes de uma criação, edição ou mudança de lugar feita pela Yulow. */
    postDesfazer: (id, conversaId) => postJson(`/acoes/${encodeURIComponent(id)}/desfazer`, { conversaId }),
};
