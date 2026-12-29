import { lerCorpo, responderErro, responderJson } from './http.js';
import { getServidor, lerLog, listarServidores, pararServidor } from './servidoresDev.js';

const ROTA_LOG = /^\/api\/servidores\/([0-9a-f-]{36})\/log$/;
const ROTA_PARAR = /^\/api\/servidores\/([0-9a-f-]{36})\/parar$/;
const LINHAS_NA_TELA = 300;

const getLog = (res, id) => {
    const servidor = getServidor(id);
    if (!servidor) return responderErro(res, 404, 'Esse servidor não existe mais.');
    return responderJson(res, 200, { texto: lerLog(servidor, { linhas: LINHAS_NA_TELA }).texto });
};

// O botão Parar da janela de servidores.
const postParar = async (req, res, id) => {
    if (!(await lerCorpo(req))) return responderErro(res, 400, 'Não consegui ler o pedido.');
    const servidor = getServidor(id);
    if (!servidor) return responderErro(res, 404, 'Esse servidor não existe mais.');
    await pararServidor(servidor);
    return responderJson(res, 200, { id });
};

/** Atende a lista, o log e o parar dos servidores de desenvolvimento. Devolve false quando o endereço não é deles. */
export const encaminharServidores = async (req, res, pathname) => {
    if (req.method === 'GET' && pathname === '/api/servidores') {
        responderJson(res, 200, { servidores: listarServidores() });
        return true;
    }
    const [, idDoLog] = pathname.match(ROTA_LOG) ?? [];
    if (idDoLog && req.method === 'GET') {
        getLog(res, idDoLog);
        return true;
    }
    const [, idParar] = pathname.match(ROTA_PARAR) ?? [];
    if (!idParar || req.method !== 'POST') return false;
    await postParar(req, res, idParar);
    return true;
};
