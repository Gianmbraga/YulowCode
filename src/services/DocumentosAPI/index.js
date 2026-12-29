import { postJson } from '../BaseAPI';

export const documentosAPI = {
    // Word ou Excel em base64; o servidor devolve { texto } sem guardar o arquivo.
    postTexto: ({ nome, dados }) => postJson('/documentos/texto', { nome, dados }),
};
