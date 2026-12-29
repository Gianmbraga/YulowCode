import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gravarComSeguranca } from './arquivos.js';

const PASTA = fileURLToPath(new URL('../dados/anexos', import.meta.url));

export const EXTENSOES = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
};

const TIPOS_DO_ARQUIVO = Object.fromEntries(Object.entries(EXTENSOES).map(([tipo, extensao]) => [extensao, tipo]));

// O nome vira caminho no disco: o formato fixo impede pedidos como "../../algo".
const FORMATO_ARQUIVO = /^[0-9a-f-]{36}\.(png|jpg|gif|webp|pdf)$/;

export const isBinario = (anexo) => anexo.tipo === 'imagem' || anexo.tipo === 'pdf';

const guardar = async ({ tipo, nome, mediaType, dados }) => {
    const arquivo = `${randomUUID()}.${EXTENSOES[mediaType]}`;
    await gravarComSeguranca(path.join(PASTA, arquivo), Buffer.from(dados, 'base64'));
    return { tipo, nome, arquivo };
};

/**
 * Imagens e PDFs vão para arquivos próprios, e a conversa guarda só o nome deles.
 * Assim o JSON da conversa continua pequeno e a busca não varre base64.
 */
export const guardarAnexos = (anexos) => Promise.all(anexos.map((anexo) => (isBinario(anexo) && anexo.dados ? guardar(anexo) : anexo)));

/**
 * Os anexos binários de uma pergunta salva, de volta em base64, para reenviar ao Claude ao editar
 * ou gerar de novo. Os que sumiram do disco ficam de fora.
 */
export const carregarAnexos = async (anexos = []) => {
    const binarios = await Promise.all(anexos.filter(isBinario).map(async ({ tipo, nome, arquivo }) => {
        const lido = await lerAnexo(arquivo);
        return lido && { tipo, nome, mediaType: lido.mediaType, dados: lido.conteudo.toString('base64') };
    }));
    return binarios.filter(Boolean);
};

/** O arquivo de um anexo e o tipo dele, ou null quando o nome é inválido ou o arquivo sumiu. */
export const lerAnexo = async (arquivo) => {
    if (!FORMATO_ARQUIVO.test(arquivo)) return null;
    try {
        return { conteudo: await readFile(path.join(PASTA, arquivo)), mediaType: TIPOS_DO_ARQUIVO[arquivo.split('.').pop()] };
    } catch {
        return null;
    }
};

/** Apaga os arquivos dos anexos de uma conversa. */
export const apagarAnexos = (mensagens = []) => {
    const arquivos = mensagens.flatMap(({ anexos = [] }) => anexos.map(({ arquivo }) => arquivo)).filter((arquivo) => FORMATO_ARQUIVO.test(arquivo ?? ''));
    return Promise.all(arquivos.map((arquivo) => rm(path.join(PASTA, arquivo), { force: true })));
};
