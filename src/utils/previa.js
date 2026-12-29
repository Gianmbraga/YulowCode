/** As linguagens de bloco que ganham o botão Visualizar, e como cada uma aparece. */
export const PREVIAS = {
    html: { tipo: 'pagina', extensao: 'html', mime: 'text/html' },
    htm: { tipo: 'pagina', extensao: 'html', mime: 'text/html' },
    svg: { tipo: 'imagem', extensao: 'svg', mime: 'image/svg+xml' },
    mermaid: { tipo: 'diagrama', extensao: 'mmd', mime: 'text/plain' },
};

/**
 * Sem internet nenhuma: a página não carrega nada de fora nem envia dados, para um código plantado por
 * uma página lida não conseguir levar trechos dos chats embora. Imagens e fontes só embutidas.
 */
const POLITICA = [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'font-src data:',
    'media-src data: blob:',
    "form-action 'none'",
    "base-uri 'none'",
].join('; ');

// target="_blank" num iframe sem allow-popups faz o clique em link não sair dele.
const CABECALHO = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLITICA}"><base target="_blank">`;

// O redirecionamento por meta não é barrado pela política acima.
const REDIRECIONAMENTO = /<meta[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/gi;
const DOCTYPE = /<!doctype[^>]*>/gi;

/**
 * A página do Claude pronta para o iframe. A política vem antes de tudo, até de um script no topo
 * do código, por isso o doctype original sai e o nosso entra no lugar.
 */
export const montarPagina = (codigo) => `${CABECALHO}${codigo.replace(DOCTYPE, '').replace(REDIRECIONAMENTO, '')}`;

const ESTILO_IMAGEM = '<style>html,body{height:100%;margin:0}body{display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#fff}svg{max-width:100%;height:auto}</style>';

/** Um SVG (do Claude ou de um diagrama) centralizado numa página em branco. Roda sem scripts. */
export const montarImagem = (svg) => `${CABECALHO}${ESTILO_IMAGEM}${svg.replace(REDIRECIONAMENTO, '')}`;
