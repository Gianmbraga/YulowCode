import { mkdir, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apagarAnexos } from './anexos.js';
import { gravarComSeguranca } from './arquivos.js';

const PASTA = fileURLToPath(new URL('../dados/conversas', import.meta.url));
const TAMANHO_TITULO = 60;
// O id vira nome de arquivo: o formato fixo impede pedidos como "../../algo".
export const FORMATO_ID = /^[0-9a-f-]{36}$/i;

const getArquivo = (id) => path.join(PASTA, `${id}.json`);

const encurtar = (texto) => (texto.length > TAMANHO_TITULO ? `${texto.slice(0, TAMANHO_TITULO - 1).trimEnd()}…` : texto);

const criarTitulo = ({ texto, anexos }) => {
    const primeiraFrase = texto.split(/\n|(?<=[.!?])\s/)[0].trim();
    return encurtar(primeiraFrase || anexos[0]?.nome || 'Conversa sem título');
};

export const lerConversa = async (id) => {
    if (!FORMATO_ID.test(String(id))) return null;
    try {
        return JSON.parse(await readFile(getArquivo(id), 'utf8'));
    } catch {
        return null;
    }
};

/** Todas as conversas, com as mensagens, da mais recente para a mais antiga. */
export const lerTodasConversas = async () => {
    await mkdir(PASTA, { recursive: true });
    const ids = (await readdir(PASTA)).filter((nome) => nome.endsWith('.json')).map((nome) => nome.slice(0, -'.json'.length));
    const conversas = await Promise.all(ids.map(lerConversa));
    return conversas.filter(Boolean).sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
};

/** Lista para a tela, sem as mensagens. */
export const listarConversas = async () => (await lerTodasConversas())
    .map(({ id, titulo, atualizadaEm, projetoId = null }) => ({ id, titulo, atualizadaEm, projetoId }));

/** Acrescenta uma pergunta e a resposta, mesmo que a resposta tenha sido interrompida. O projeto só vale ao criar. */
export const salvarTurno = async ({ id, sessionId, projetoId, pergunta, resposta, acoes = [] }) => {
    const agora = new Date().toISOString();
    const nova = { id, projetoId: projetoId ?? null, titulo: criarTitulo(pergunta), criadaEm: agora, mensagens: [] };
    const conversa = (await lerConversa(id)) ?? nova;
    const mensagens = [...conversa.mensagens, { autor: 'voce', ...pergunta }];
    if (resposta || acoes.length) mensagens.push({ autor: 'claude', texto: resposta, ...(acoes.length && { acoes }) });
    const atualizada = { ...conversa, sessionId: sessionId ?? conversa.sessionId, atualizadaEm: agora, mensagens };
    await gravarComSeguranca(getArquivo(id), JSON.stringify(atualizada));
};

/** Troca o projeto da conversa. As notas do novo projeto valem a partir da próxima mensagem. */
export const moverConversa = async (id, projetoId) => {
    const conversa = await lerConversa(id);
    if (!conversa) return null;
    const movida = { ...conversa, projetoId };
    await gravarComSeguranca(getArquivo(id), JSON.stringify(movida));
    return movida;
};

export const apagarConversa = async (id) => {
    const conversa = await lerConversa(id);
    if (!conversa) return;
    await apagarAnexos(conversa.mensagens);
    await rm(getArquivo(id), { force: true });
};
