import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { gravarComSeguranca } from './arquivos.js';
import { isSecreto, PASTAS_IGNORADAS } from './caminhos.js';
import { extrairTexto, isDocumento } from './documentos.js';

const TAMANHO_MAXIMO_LEITURA = 2 * 1024 * 1024;
const TAMANHO_MAXIMO_BUSCA = 1024 * 1024;
const LINHAS_POR_LEITURA = 400;
const MAXIMO_ITENS_DA_PASTA = 300;
const MAXIMO_ARQUIVOS_NA_BUSCA = 4000;
const MAXIMO_RESULTADOS = 60;
const MAXIMO_LINHAS_NA_TELA = 300;

const isBinario = (texto) => texto.includes('\u0000');

const lerTexto = async (caminho, tamanhoMaximo) => {
    const info = await stat(caminho);
    if (info.isDirectory()) return { erro: 'Isso é uma pasta. Use listar_pasta.' };
    if (info.size > tamanhoMaximo) return { erro: 'O arquivo é grande demais para ler aqui.' };
    const texto = await readFile(caminho, 'utf8');
    return isBinario(texto) ? { erro: 'Não é um arquivo de texto.' } : { texto };
};

// PDF, Word e Excel viram texto antes; o resto precisa já ser texto.
const lerConteudo = (caminho) => (isDocumento(caminho) ? extrairTexto(caminho) : lerTexto(caminho, TAMANHO_MAXIMO_LEITURA));

/** Um trecho do arquivo com o número de cada linha, como num editor. */
export const lerArquivo = async ({ caminho, inicio = 1, linhas = LINHAS_POR_LEITURA }) => {
    const { texto, erro } = await lerConteudo(caminho);
    if (erro) return erro;
    const todas = texto.split(/\r?\n/);
    const fim = Math.min(todas.length, inicio + linhas - 1);
    const trecho = todas.slice(inicio - 1, fim).map((linha, i) => `${inicio + i}\t${linha}`).join('\n');
    const aviso = fim < todas.length ? `\n\n[continua: use inicio=${fim + 1} para ler o resto]` : '';
    return `${caminho} (linhas ${inicio} a ${fim} de ${todas.length})\n\n${trecho}${aviso}`;
};

export const listarPasta = async (caminho) => {
    const itens = (await readdir(caminho, { withFileTypes: true })).filter(({ name }) => !isSecreto(path.join(caminho, name)));
    const ordenados = itens
        .map((item) => (item.isDirectory() ? `${item.name}/` : item.name))
        .sort((a, b) => Number(!a.endsWith('/')) - Number(!b.endsWith('/')) || a.localeCompare(b));
    const resto = ordenados.length > MAXIMO_ITENS_DA_PASTA ? `\n... e mais ${ordenados.length - MAXIMO_ITENS_DA_PASTA}` : '';
    return `${caminho}\n\n${ordenados.slice(0, MAXIMO_ITENS_DA_PASTA).join('\n') || '(vazia)'}${resto}`;
};

// Anda pela pasta sem entrar em node_modules, .git e afins, e sem passar dos limites.
async function* percorrer(pasta, contagem) {
    let itens;
    try {
        itens = await readdir(pasta, { withFileTypes: true });
    } catch {
        return;
    }
    for (const item of itens) {
        if (contagem.arquivos >= MAXIMO_ARQUIVOS_NA_BUSCA) return;
        const caminho = path.join(pasta, item.name);
        if (isSecreto(caminho)) continue;
        if (item.isDirectory() && !PASTAS_IGNORADAS.has(item.name)) yield* percorrer(caminho, contagem);
        if (item.isFile()) {
            contagem.arquivos += 1;
            yield caminho;
        }
    }
}

const buscarNoArquivo = async (caminho, termo) => {
    try {
        const { texto } = await lerTexto(caminho, TAMANHO_MAXIMO_BUSCA);
        if (!texto) return [];
        return texto.split(/\r?\n/)
            .map((linha, i) => ({ linha, numero: i + 1 }))
            .filter(({ linha }) => linha.toLowerCase().includes(termo))
            .map(({ linha, numero }) => `${caminho}:${numero}: ${linha.trim().slice(0, 200)}`);
    } catch {
        return [];
    }
};

/** Procura um texto (sem diferenciar maiúsculas) em todos os arquivos de texto da pasta. */
export const buscarTexto = async ({ caminho, texto, extensao }) => {
    const termo = texto.toLowerCase();
    const contagem = { arquivos: 0 };
    const resultados = [];
    for await (const arquivo of percorrer(caminho, contagem)) {
        if (extensao && !arquivo.toLowerCase().endsWith(extensao.toLowerCase())) continue;
        resultados.push(...await buscarNoArquivo(arquivo, termo));
        if (resultados.length >= MAXIMO_RESULTADOS) break;
    }
    const limite = contagem.arquivos >= MAXIMO_ARQUIVOS_NA_BUSCA ? `\n\n[parei em ${MAXIMO_ARQUIVOS_NA_BUSCA} arquivos: procure numa pasta mais específica]` : '';
    if (!resultados.length) return `Nada encontrado em ${contagem.arquivos} arquivos.${limite}`;
    return `${resultados.slice(0, MAXIMO_RESULTADOS).join('\n')}${limite}`;
};

const marcar = (tipo, texto) => texto.split(/\r?\n/).map((linha) => ({ tipo, texto: linha }));

const limitarNaTela = (linhas) => (linhas.length > MAXIMO_LINHAS_NA_TELA
    ? [...linhas.slice(0, MAXIMO_LINHAS_NA_TELA), { tipo: ' ', texto: `... mais ${linhas.length - MAXIMO_LINHAS_NA_TELA} linhas` }]
    : linhas);

// Linhas iguais no começo e no fim dos dois trechos são contexto: só o meio aparece como removido e adicionado.
const compararTrechos = (atual, novo) => {
    const antes = atual.split(/\r?\n/);
    const depois = novo.split(/\r?\n/);
    let inicio = 0;
    while (inicio < antes.length && inicio < depois.length && antes[inicio] === depois[inicio]) inicio += 1;
    let fim = 0;
    while (fim < antes.length - inicio && fim < depois.length - inicio && antes.at(-1 - fim) === depois.at(-1 - fim)) fim += 1;
    const contexto = (linhas) => linhas.map((texto) => ({ tipo: ' ', texto }));
    return [
        ...contexto(antes.slice(0, inicio)),
        ...antes.slice(inicio, antes.length - fim).map((texto) => ({ tipo: '-', texto })),
        ...depois.slice(inicio, depois.length - fim).map((texto) => ({ tipo: '+', texto })),
        ...contexto(antes.slice(antes.length - fim)),
    ];
};

const contarOcorrencias = (texto, trecho) => texto.split(trecho).length - 1;

// No Windows o arquivo costuma ter CRLF, e o Claude escreve o trecho com LF.
const adaptarQuebras = (conteudo, trecho) => (conteudo.includes('\r\n') ? trecho.replace(/\r?\n/g, '\r\n') : trecho);

/** Monta a edição sem gravar: { edicao } com o conteúdo novo e o que muda, ou { erro }. */
export const prepararEdicao = async ({ caminho, atual, novo }) => {
    if (isDocumento(caminho)) return { erro: ERRO_DOCUMENTO };
    const { texto, erro } = await lerTexto(caminho, TAMANHO_MAXIMO_LEITURA).catch(() => ({ erro: 'Esse arquivo não existe.' }));
    if (erro) return { erro };
    const trechoAtual = adaptarQuebras(texto, atual);
    const ocorrencias = contarOcorrencias(texto, trechoAtual);
    if (ocorrencias === 0) return { erro: 'Não achei esse trecho no arquivo. Leia o arquivo de novo e copie o trecho exatamente como está.' };
    if (ocorrencias > 1) return { erro: `Esse trecho aparece ${ocorrencias} vezes. Inclua mais linhas em volta para ele ser único.` };

    const inicio = texto.slice(0, texto.indexOf(trechoAtual)).split('\n').length;
    const conteudo = texto.replace(trechoAtual, () => adaptarQuebras(texto, novo));
    const linhas = limitarNaTela(compararTrechos(atual, novo));
    return { edicao: { acao: 'editar', caminho, conteudo, original: texto, inicio, linhas } };
};

/** Monta a criação de um arquivo novo, sem gravar. Nunca substitui um que já existe. */
const ERRO_DOCUMENTO = 'Gravar texto puro em PDF, Word ou Excel deixaria o arquivo corrompido. Use criar_documento (com substituir: true para trocar um que já existe).';

export const prepararCriacao = async ({ caminho, conteudo }) => {
    if (isDocumento(caminho)) return { erro: ERRO_DOCUMENTO };
    const isExistente = await stat(caminho).then(() => true, () => false);
    if (isExistente) return { erro: 'Esse arquivo já existe. Para mudar o que tem nele, use editar_arquivo.' };
    return { edicao: { acao: 'criar', caminho, conteudo, original: null, inicio: 1, linhas: limitarNaTela(marcar('+', conteudo)) } };
};

export const gravarEdicao = ({ caminho, conteudo }) => gravarComSeguranca(caminho, conteudo);
