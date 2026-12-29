import { getJson, putJson } from '../BaseAPI';

export const instrucoesAPI = {
    getInstrucoes: () => getJson('/instrucoes'),
    putInstrucoes: (texto) => putJson('/instrucoes', { texto }),
};
