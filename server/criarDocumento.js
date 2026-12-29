import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import writeXlsxFile from 'write-excel-file/node';
import { gerarPdf } from './pdfDeMarkdown.js';
import { gerarWord } from './wordDeMarkdown.js';

const MAXIMO_LINHAS_NA_TELA = 80;
const MAXIMO_ABAS = 20;
const MAXIMO_LINHAS_POR_ABA = 20_000;
const TAMANHO_NOME_ABA = 31;

const FORMATOS = { '.docx': 'Word', '.xlsx': 'Excel', '.pdf': 'PDF' };

export const getFormato = (caminho) => FORMATOS[path.extname(caminho).toLowerCase()] ?? null;

// O Excel recusa nomes de aba com estes caracteres, repetidos ou com mais de 31 letras.
const limparNomesDasAbas = (abas) => {
    const usados = new Set();
    return abas.map(({ nome, linhas }, indice) => {
        let limpo = String(nome || `Aba ${indice + 1}`).replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, TAMANHO_NOME_ABA) || `Aba ${indice + 1}`;
        while (usados.has(limpo.toLowerCase())) limpo = `${limpo.slice(0, TAMANHO_NOME_ABA - 3)} ${indice + 1}`;
        usados.add(limpo.toLowerCase());
        return { nome: limpo, linhas };
    });
};

// A primeira linha de cada aba é o cabeçalho, em negrito e fixa no topo. Texto que começa com = fica texto:
// a planilha não ganha fórmula escondida.
const montarAba = ({ nome, linhas }) => ({
    sheet: nome,
    stickyRowsCount: linhas.length > 1 ? 1 : 0,
    data: linhas.map((linha, indice) => linha.map((valor) => {
        if (valor === null || valor === undefined || valor === '') return null;
        return indice === 0 ? { value: String(valor), fontWeight: 'bold' } : { value: valor };
    })),
});

const gerarPlanilha = ({ abas }) => writeXlsxFile(abas.map(montarAba), { fontFamily: 'Calibri', fontSize: 11 }).toBuffer();

const GERADORES = { Word: gerarWord, PDF: gerarPdf, Excel: gerarPlanilha };

const marcar = (linhas) => linhas.map((texto) => ({ tipo: '+', texto }));

const limitarNaTela = (linhas) => (linhas.length > MAXIMO_LINHAS_NA_TELA
    ? [...linhas.slice(0, MAXIMO_LINHAS_NA_TELA), { tipo: ' ', texto: `... mais ${linhas.length - MAXIMO_LINHAS_NA_TELA} linhas` }]
    : linhas);

// No cartão, a planilha aparece aba por aba, com as colunas separadas por |.
const previaDaPlanilha = (abas) => abas.flatMap(({ nome, linhas }) => [
    `[aba ${nome}]`,
    ...linhas.map((linha) => linha.map((valor) => (valor === null || valor === undefined ? '' : String(valor))).join(' | ')),
]);

const validarConteudo = ({ formato, conteudo, abas }) => {
    if (formato === 'Excel') {
        if (!abas?.length) return 'Para Excel, mande as abas (cada uma com nome e linhas). A primeira linha é o cabeçalho.';
        if (abas.length > MAXIMO_ABAS) return `No máximo ${MAXIMO_ABAS} abas.`;
        if (abas.some(({ linhas }) => linhas.length > MAXIMO_LINHAS_POR_ABA)) return `No máximo ${MAXIMO_LINHAS_POR_ABA} linhas por aba.`;
        return null;
    }
    if (!conteudo?.trim()) return `Para ${formato}, mande o conteúdo em Markdown.`;
    return null;
};

/**
 * Monta o pedido de criar um documento, sem gravar: { operacao, dados } ou { erro }. Substituir um documento
 * existente só com substituir: true, e a operação avisa que é substituição, para sempre perguntar.
 */
export const prepararDocumento = async ({ caminho, conteudo, abas, titulo, substituir = false }) => {
    const formato = getFormato(caminho);
    if (!formato) return { erro: 'criar_documento faz só .docx (Word), .xlsx (Excel) e .pdf. Para outros formatos, use criar_arquivo.' };
    const erro = validarConteudo({ formato, conteudo, abas });
    if (erro) return { erro };

    const info = await stat(caminho).catch(() => null);
    if (info?.isDirectory()) return { erro: 'Esse caminho é uma pasta.' };
    if (info && !substituir) return { erro: 'Esse arquivo já existe. Para trocar o conteúdo dele, chame de novo com substituir: true (o usuário sempre confirma, e a formatação original se perde).' };

    const abasLimpas = formato === 'Excel' ? limparNomesDasAbas(abas) : null;
    const previa = formato === 'Excel' ? previaDaPlanilha(abasLimpas) : conteudo.split(/\r?\n/);
    const nome = titulo?.trim() || path.basename(caminho, path.extname(caminho));
    return {
        operacao: { acao: 'documento', caminho, formato, isSubstituir: Boolean(info), linhas: limitarNaTela(marcar(previa)) },
        dados: { formato, markdown: conteudo, abas: abasLimpas, titulo: nome },
    };
};

/** Gera os bytes do documento. */
export const gerarDocumento = (dados) => GERADORES[dados.formato](dados);

/** O conteúdo atual do arquivo, para o Desfazer de uma substituição; null se ele ainda não existe. */
export const lerAtual = (caminho) => readFile(caminho).catch(() => null);
