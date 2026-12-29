import { getJson } from '../BaseAPI';

export const modelosAPI = {
    /** Os modelos que a conta pode usar, com { valor, nome, descricao, esforcos }. */
    getModelos: () => getJson('/modelos'),
};
