import { Marked } from 'marked';
import { abrirEdge } from './navegador.js';

const escapar = (texto) => texto.replace(/[&<>"']/g, (letra) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[letra]));

// HTML escrito no meio do Markdown vira texto, e imagem vira só a legenda: o PDF não carrega nada de fora
// nem do disco. A política de segurança abaixo repete a trava, caso algo escape do conversor.
const conversor = new Marked({
    gfm: true,
    renderer: {
        html: ({ text }) => escapar(text),
        image: ({ text }) => `<em>[imagem: ${escapar(text)}]</em>`,
    },
});

const ESTILO = `
body { font-family: 'Segoe UI', Calibri, sans-serif; font-size: 11pt; line-height: 1.5; color: #222; }
h1, h2, h3, h4 { color: #1f3864; margin: 1.2em 0 0.4em; line-height: 1.25; }
h1 { font-size: 20pt; border-bottom: 1px solid #ccd; padding-bottom: 4px; }
h2 { font-size: 15pt; } h3 { font-size: 12.5pt; }
table { border-collapse: collapse; width: 100%; margin: 0.8em 0; page-break-inside: auto; }
th, td { border: 1px solid #bbb; padding: 5px 8px; text-align: left; vertical-align: top; }
th { background: #d9e2f3; }
tr { page-break-inside: avoid; }
code { font-family: Consolas, monospace; background: #f2f2f2; padding: 1px 4px; border-radius: 3px; font-size: 9.5pt; }
pre { background: #f2f2f2; padding: 10px; border-radius: 4px; white-space: pre-wrap; page-break-inside: avoid; }
pre code { background: none; padding: 0; }
blockquote { border-left: 3px solid #aab; margin: 0.8em 0; padding: 0 12px; color: #555; }
a { color: #2e5bba; }
`;

const montarHtml = ({ markdown, titulo }) => `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${escapar(titulo)}</title><style>${ESTILO}</style></head>
<body>${conversor.parse(markdown)}</body></html>`;

/** Monta um PDF a partir de Markdown, impresso pelo Edge sem janela, sem script e sem rede. */
export const gerarPdf = async ({ markdown, titulo }) => {
    const navegador = await abrirEdge();
    if (!navegador) throw new Error('Não consegui abrir o Microsoft Edge para montar o PDF. Ele está instalado?');
    try {
        const contexto = await navegador.newContext({ javaScriptEnabled: false, serviceWorkers: 'block', acceptDownloads: false });
        await contexto.route('**/*', (rota) => rota.abort('blockedbyclient'));
        const pagina = await contexto.newPage();
        await pagina.setContent(montarHtml({ markdown, titulo }), { waitUntil: 'load' });
        return await pagina.pdf({ format: 'A4', printBackground: true, margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' } });
    } finally {
        await navegador.close().catch(() => {});
    }
};
