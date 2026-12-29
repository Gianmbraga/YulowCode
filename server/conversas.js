import { mkdir, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apagarAnexos } from './anexos.js';
import { gravarComSeguranca } from './arquivos.js';

const PASTA = fileURLToPath(new URL('../dados/conversas', import.meta.url));
const TAMANHO_TITULO = 60;
export const TAMANHO_MAXIMO_TITULO = 100;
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

/**
 * Acrescenta uma pergunta e a resposta, mesmo que a resposta tenha sido interrompida. O projeto só vale ao criar.
 * Com manterAte, a pergunta substitui a de mesmo índice e tudo o que vinha depois dela.
 */
export const salvarTurno = async ({ id, sessionId, projetoId, pergunta, resposta, acoes = [], ponto = null, manterAte = null, isUsouInternet = false }) => {
    const agora = new Date().toISOString();
    const nova = { id, projetoId: projetoId ?? null, titulo: criarTitulo(pergunta), criadaEm: agora, mensagens: [] };
    // Os avisos de ações desfeitas já foram junto desta pergunta: saem da conversa.
    const { avisos, ...conversa } = (await lerConversa(id)) ?? nova;
    // Ao editar, a pergunta editada e tudo depois dela saem; os anexos que só elas usavam também.
    const isEdicao = manterAte !== null;
    const anteriores = isEdicao ? conversa.mensagens.slice(0, manterAte) : conversa.mensagens;
    const mensagens = [...anteriores, { autor: 'voce', ...pergunta }];
    // isUsouInternet decide se os scripts da pré-visualização rodam sozinhos quando o histórico for aberto.
    if (resposta || acoes.length) mensagens.push({ autor: 'claude', texto: resposta, isUsouInternet, ...(acoes.length && { acoes }), ...(ponto && { pontoDaSessao: ponto }) });
    // Um título dado à mão não é trocado ao editar a primeira pergunta.
    const isNovoTitulo = isEdicao && manterAte === 0 && !conversa.isTituloManual;
    const titulo = isNovoTitulo ? criarTitulo(pergunta) : conversa.titulo;
    const atualizada = { ...conversa, titulo, sessionId: sessionId ?? conversa.sessionId, atualizadaEm: agora, mensagens };
    await gravarComSeguranca(getArquivo(id), JSON.stringify(atualizada));
    if (isEdicao) await apagarAnexos(getDescartadas({ antigas: conversa.mensagens.slice(manterAte), mantidos: pergunta.anexos }));
};

// Das mensagens descartadas, as que não emprestaram anexos para a pergunta editada.
const getDescartadas = ({ antigas, mantidos = [] }) => {
    const emUso = new Set(mantidos.map(({ arquivo }) => arquivo).filter(Boolean));
    return antigas.map(({ anexos = [], ...mensagem }) => ({ ...mensagem, anexos: anexos.filter(({ arquivo }) => !emUso.has(arquivo)) }));
};

const marcarNaMensagem = (acaoId) => (mensagem) => (mensagem.acoes
    ? { ...mensagem, acoes: mensagem.acoes.map((acao) => (acao.id === acaoId ? { ...acao, estado: 'desfeita' } : acao)) }
    : mensagem);

/**
 * Marca a ação como desfeita no histórico e guarda um aviso para a próxima pergunta,
 * para a Yulow saber que o arquivo voltou a ser como era.
 */
export const marcarDesfeita = async ({ conversaId, acaoId, aviso }) => {
    const conversa = await lerConversa(conversaId);
    if (!conversa) return;
    const atualizada = { ...conversa, mensagens: conversa.mensagens.map(marcarNaMensagem(acaoId)), avisos: [...(conversa.avisos ?? []), aviso] };
    await gravarComSeguranca(getArquivo(conversa.id), JSON.stringify(atualizada));
};

/** Troca o título da conversa e marca que ele foi dado à mão. */
export const renomearConversa = async (id, titulo) => {
    const conversa = await lerConversa(id);
    if (!conversa) return null;
    const renomeada = { ...conversa, titulo, isTituloManual: true };
    await gravarComSeguranca(getArquivo(id), JSON.stringify(renomeada));
    return renomeada;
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
