export const HOST = '127.0.0.1';
export const PORTA = Number(process.env.YULOWCODE_PORTA) || 5199;
const TAMANHO_MAXIMO = 1_000_000;
const HOSTS_PERMITIDOS = [`${HOST}:${PORTA}`, `localhost:${PORTA}`];

const isHostLocal = ({ headers }) => HOSTS_PERMITIDOS.includes(headers.host);
const isMesmaOrigem = ({ headers }) => HOSTS_PERMITIDOS.some((host) => headers.origin === `http://${host}`);

// Impede que outro site aberto no navegador use a assinatura ou leia as conversas por este servidor.
// GET não leva Origin quando vem da própria página, então ali vale o Sec-Fetch-Site.
export const isPedidoDaPagina = (req) => {
    if (!isHostLocal(req)) return false;
    if (req.method === 'GET') return req.headers['sec-fetch-site'] === 'same-origin';
    if (req.method === 'DELETE') return isMesmaOrigem(req);
    return isMesmaOrigem(req) && Boolean(req.headers['content-type']?.startsWith('application/json'));
};

export const lerJson = async (req, tamanhoMaximo = TAMANHO_MAXIMO) => {
    const partes = [];
    let tamanho = 0;
    for await (const parte of req) {
        tamanho += parte.length;
        if (tamanho > tamanhoMaximo) throw new Error('Mensagem grande demais.');
        partes.push(parte);
    }
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
};

/** O corpo do pedido, ou null quando não dá para ler. */
export const lerCorpo = async (req, tamanhoMaximo) => {
    try {
        return await lerJson(req, tamanhoMaximo);
    } catch {
        return null;
    }
};

export const responderJson = (res, status, corpo) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(corpo));
};

export const responderErro = (res, status, mensagem) => responderJson(res, status, { mensagem });
