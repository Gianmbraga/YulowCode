import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import mammoth from 'mammoth';
import readXlsxFile from 'read-excel-file/node';
import { extractText, getDocumentProxy } from 'unpdf';

// Word e Excel são zip: o limite também segura um arquivo que se expande demais na memória.
const TAMANHO_MAXIMO_DOCUMENTO = 20 * 1024 * 1024;
const MAXIMO_LINHAS_POR_ABA = 5000;
const MAXIMO_EM_CACHE = 5;
const FORMATOS_ANTIGOS = { '.doc': 'Word', '.xls': 'Excel', '.ppt': 'PowerPoint' };

const formatarCelula = (valor) => {
    if (valor === null || valor === undefined) return '';
    if (valor instanceof Date) return valor.toISOString().slice(0, 10);
    // Tab separa as colunas; dentro da célula, vira espaço para a linha não quebrar.
    return String(valor).replace(/[\t\r\n]+/g, ' ').trim();
};

const lerPlanilha = async (conteudo) => (await readXlsxFile(conteudo)).map(({ sheet, data }) => {
    const linhas = data.slice(0, MAXIMO_LINHAS_POR_ABA).map((linha) => linha.map(formatarCelula).join('\t').trimEnd());
    const cortadas = data.length > MAXIMO_LINHAS_POR_ABA ? `\n[mais ${data.length - MAXIMO_LINHAS_POR_ABA} linhas não mostradas]` : '';
    return `## Aba: ${sheet} (${data.length} linhas, colunas separadas por tab)\n${linhas.join('\n')}${cortadas}`;
}).join('\n\n');

const lerWord = async (conteudo) => (await mammoth.extractRawText({ buffer: conteudo })).value;

const lerPdf = async (conteudo) => {
    const { text, totalPages } = await extractText(await getDocumentProxy(new Uint8Array(conteudo)));
    const paginas = text.map((pagina, indice) => `## Página ${indice + 1} de ${totalPages}\n${pagina.trim()}`);
    if (!text.join('').trim()) return null;
    return paginas.join('\n\n');
};

const LEITORES = { '.pdf': lerPdf, '.docx': lerWord, '.xlsx': lerPlanilha, '.xlsm': lerPlanilha };
// O clipe manda Word e Excel para virar texto; o PDF vai inteiro ao Claude, que também vê as páginas.
const ANEXAVEIS = ['.docx', '.xlsx', '.xlsm'];
const ERRO_ABRIR = 'Não consegui abrir esse documento. Ele pode estar corrompido ou protegido por senha.';
const ERRO_SEM_TEXTO = 'O PDF não tem texto, provavelmente é escaneado. Peça para o usuário anexar pelo clipe: assim você vê as páginas como imagem.';

// Ler em partes chama a extração de novo a cada parte: guarda as últimas, enquanto o arquivo não muda.
const cache = new Map();

const guardar = (chave, texto) => {
    cache.delete(chave);
    cache.set(chave, texto);
    if (cache.size > MAXIMO_EM_CACHE) cache.delete(cache.keys().next().value);
    return { texto };
};

/** Se o caminho é de um documento que vira texto aqui: PDF, Word (.docx) ou Excel (.xlsx). */
export const isDocumento = (caminho) => {
    const extensao = path.extname(caminho).toLowerCase();
    return Boolean(LEITORES[extensao] || FORMATOS_ANTIGOS[extensao]);
};

/** O texto de um PDF, .docx ou .xlsx, ou { erro } com o que dizer ao Claude. */
export const extrairTexto = async (caminho) => {
    const extensao = path.extname(caminho).toLowerCase();
    if (FORMATOS_ANTIGOS[extensao]) return { erro: `É um arquivo do ${FORMATOS_ANTIGOS[extensao]} no formato antigo (${extensao}). Peça para o usuário salvar como ${extensao}x e tente de novo.` };

    const info = await stat(caminho);
    if (info.size > TAMANHO_MAXIMO_DOCUMENTO) return { erro: 'O documento é grande demais (mais de 20 MB).' };
    const chave = `${caminho}|${info.mtimeMs}|${info.size}`;
    if (cache.has(chave)) return guardar(chave, cache.get(chave));

    try {
        const texto = await LEITORES[extensao](await readFile(caminho));
        if (texto === null) return { erro: ERRO_SEM_TEXTO };
        return guardar(chave, texto);
    } catch {
        return { erro: ERRO_ABRIR };
    }
};

/** O texto de um Word ou Excel anexado pelo clipe, que chega em memória. Devolve { texto } ou { erro } para a tela. */
export const converterAnexo = async ({ nome, conteudo }) => {
    const extensao = path.extname(nome).toLowerCase();
    if (!ANEXAVEIS.includes(extensao)) return { erro: 'Só converto Word (.docx) e Excel (.xlsx).' };
    if (conteudo.length > TAMANHO_MAXIMO_DOCUMENTO) return { erro: `"${nome}" passa de 20 MB.` };
    try {
        return { texto: await LEITORES[extensao](conteudo) };
    } catch {
        return { erro: `Não consegui abrir "${nome}". Ele pode estar corrompido ou protegido por senha.` };
    }
};
