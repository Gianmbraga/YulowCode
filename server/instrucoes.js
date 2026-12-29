import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gravarComSeguranca } from './arquivos.js';

// Um .md solto em dados/, para abrir e editar fácil no VS Code também.
const ARQUIVO = fileURLToPath(new URL('../dados/instrucoes.md', import.meta.url));
export const TAMANHO_INSTRUCOES = 10_000;

/** O que o usuário escreveu em "Sobre você". Vazio quando ainda não escreveu nada. */
export const lerInstrucoes = async () => {
    try {
        return await readFile(ARQUIVO, 'utf8');
    } catch {
        return '';
    }
};

// Só a rota /api/instrucoes chama isto, pelo clique em Salvar: o Claude não tem ferramenta que grave aqui.
export const gravarInstrucoes = (texto) => gravarComSeguranca(ARQUIVO, texto);
