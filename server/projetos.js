import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gravarComSeguranca } from './arquivos.js';

const PASTA = fileURLToPath(new URL('../dados/projetos', import.meta.url));
const INDICE = path.join(PASTA, 'projetos.json');
const TAMANHO_NOME = 60;
export const TAMANHO_ANOTACAO = 300;
export const TAMANHO_NOTAS = 100_000;

// As notas ficam num .md com o nome do projeto, para abrir e editar fácil no VS Code.
const getArquivoNotas = ({ arquivo }) => path.join(PASTA, path.basename(arquivo));

const criarNomeArquivo = (nome, usados) => {
    const base = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projeto';
    let arquivo = `${base}.md`;
    for (let numero = 2; usados.has(arquivo); numero += 1) arquivo = `${base}-${numero}.md`;
    return arquivo;
};

const gravarIndice = (projetos) => gravarComSeguranca(INDICE, JSON.stringify(projetos, null, 2));

export const limparNome = (nome) => (typeof nome === 'string' ? nome.trim().slice(0, TAMANHO_NOME) : '');

export const lerProjetos = async () => {
    try {
        return JSON.parse(await readFile(INDICE, 'utf8'));
    } catch {
        return [];
    }
};

export const getProjeto = async (id) => (await lerProjetos()).find((projeto) => projeto.id === id) ?? null;

export const lerNotas = async (projeto) => {
    try {
        return await readFile(getArquivoNotas(projeto), 'utf8');
    } catch {
        return '';
    }
};

export const criarProjeto = async (nome) => {
    const projetos = await lerProjetos();
    const arquivo = criarNomeArquivo(nome, new Set(projetos.map((projeto) => projeto.arquivo)));
    const projeto = { id: randomUUID(), nome, arquivo, criadoEm: new Date().toISOString() };
    await gravarComSeguranca(getArquivoNotas(projeto), '');
    await gravarIndice([...projetos, projeto]);
    return projeto;
};

/** Troca o nome, as notas ou os dois. O arquivo .md mantém o nome de quando foi criado. */
export const atualizarProjeto = async (projeto, { nome, notas }) => {
    if (typeof notas === 'string') await gravarComSeguranca(getArquivoNotas(projeto), notas);
    if (!nome) return projeto;

    const atualizado = { ...projeto, nome };
    const projetos = await lerProjetos();
    await gravarIndice(projetos.map((item) => (item.id === projeto.id ? atualizado : item)));
    return atualizado;
};

/** As conversas do projeto continuam salvas e passam a aparecer como avulsas. */
export const apagarProjeto = async (projeto) => {
    await rm(getArquivoNotas(projeto), { force: true });
    await gravarIndice((await lerProjetos()).filter(({ id }) => id !== projeto.id));
};

/** Acrescenta uma linha no fim das notas, com a data. */
export const anotar = async (projeto, texto) => {
    const notas = await lerNotas(projeto);
    const linha = `- ${texto.replace(/\s+/g, ' ').trim().slice(0, TAMANHO_ANOTACAO)} (${new Date().toLocaleDateString('pt-BR')})`;
    const separador = notas && !notas.endsWith('\n') ? '\n' : '';
    await gravarComSeguranca(getArquivoNotas(projeto), `${notas}${separador}${linha}\n`);
};
