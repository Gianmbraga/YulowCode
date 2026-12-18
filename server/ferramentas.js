import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { buscar, lerPagina } from './conhecimento.js';
import { getMemoria } from './memoria.js';
import { DESCRICOES_DE_ARQUIVOS, FERRAMENTAS_DE_ARQUIVOS } from './ferramentasArquivos.js';
import { TAMANHO_ANOTACAO } from './projetos.js';

const ENDERECO = /https?:\/\/[^\s"'<>()[\]{}\\`]+/g;
// Endereços que vieram de você ou de uma busca. Vale enquanto o servidor estiver aberto.
const enderecosVistos = new Set();

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });
const getCabecalho = ({ id, tipo, titulo, data }) => `[${id}] ${titulo} (${tipo}${data ? `, ${data}` : ''})`;
const normalizarEndereco = (endereco) => endereco.replace(/^http:/, 'https:').replace(/#.*$/, '').replace(/[.,;:!?/]+$/, '');

const criarBuscarChats = (getFontes) => tool(
    'buscar_chats',
    'Procura nas outras conversas do usuário aqui no YulowCode, nos chats antigos dele no claude.ai, nos projetos dele e nas anotações da pasta conhecimento. Use palavras-chave. Com consulta vazia, lista os mais recentes.',
    { consulta: z.string().describe('Palavras-chave, por exemplo: "deploy docker nginx"'), limite: z.number().int().min(1).max(30).optional() },
    async ({ consulta, limite }) => {
        const resultados = buscar(await getFontes(), consulta, limite);
        if (!resultados.length) return responder('Nada encontrado. Tente outras palavras.');
        return responder(resultados.map(({ documento, trechos }) => [getCabecalho(documento), ...trechos.map((trecho) => `  ... ${trecho} ...`)].join('\n')).join('\n\n'));
    },
    { annotations: { readOnlyHint: true }, alwaysLoad: true },
);

const criarLerChat = (getFontes) => tool(
    'ler_chat',
    'Lê uma conversa, chat, projeto ou anotação encontrado por buscar_chats, uma página por vez.',
    { id: z.string(), pagina: z.number().int().min(1).optional() },
    async ({ id, pagina = 1 }) => {
        const documento = (await getFontes()).find((item) => item.id === id);
        if (!documento) return responder('Não existe nada com esse id.');
        const { conteudo, totalPaginas } = lerPagina(documento, pagina);
        return responder(`${getCabecalho(documento)}, página ${pagina} de ${totalPaginas}\n\n${conteudo}`);
    },
    { annotations: { readOnlyHint: true }, alwaysLoad: true },
);

// Não grava nada: a sugestão vai para a tela, e só o clique do usuário em "Anotar" escreve nas notas.
// Assim uma página da internet não consegue plantar instruções na memória do projeto.
const criarSugerirAnotacao = (onSugerir) => {
    let hasSugestao = false;
    return tool(
        'sugerir_anotacao',
        'Sugere ao usuário uma linha para as notas do projeto: uma decisão, escolha de tecnologia ou preferência que valha lembrar em outras conversas. Não grava nada: o usuário vê a sugestão e decide. No máximo uma por resposta.',
        { texto: z.string().min(3).max(TAMANHO_ANOTACAO).describe('Uma linha curta, por exemplo: "Tema em verde-musgo"') },
        async ({ texto }) => {
            if (hasSugestao) return responder('Já existe uma sugestão nesta resposta.');
            hasSugestao = true;
            onSugerir(texto.replace(/\s+/g, ' ').trim());
            return responder('Sugestão mostrada ao usuário, que decide se anota. Não precisa repetir na resposta.');
        },
    );
};

/** Ferramentas de consulta, e de sugerir anotação quando a conversa é de um projeto. A conversa aberta fica fora da busca. */
export const criarServidorDeChats = ({ conversaAtualId, onSugerirAnotacao }) => {
    const getFontes = () => getMemoria({ conversaAtualId });
    const consulta = [criarBuscarChats(getFontes), criarLerChat(getFontes)];
    const tools = onSugerirAnotacao ? [...consulta, criarSugerirAnotacao(onSugerirAnotacao)] : consulta;
    return createSdkMcpServer({ name: 'chats', tools });
};

// As de arquivos fazem as próprias checagens: segredos de fora e gravação só com aprovação.
const FERRAMENTAS_LIVRES = ['WebSearch', 'mcp__chats__buscar_chats', 'mcp__chats__ler_chat', 'mcp__chats__sugerir_anotacao', ...FERRAMENTAS_DE_ARQUIVOS];

export const registrarEnderecos = (conteudo) => {
    const texto = typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo ?? '');
    for (const endereco of texto.match(ENDERECO) ?? []) enderecosVistos.add(normalizarEndereco(endereco));
};

// Uma página maliciosa poderia pedir para abrir um endereço com pedaços dos seus chats embutidos.
// Por isso só abre endereço que já apareceu inteiro, nunca um montado na hora.
export const autorizarFerramenta = async (nome, entrada) => {
    const isEnderecoVisto = nome === 'WebFetch' && enderecosVistos.has(normalizarEndereco(String(entrada.url)));
    const isPermitida = FERRAMENTAS_LIVRES.includes(nome) || isEnderecoVisto;
    if (isPermitida) return { behavior: 'allow', updatedInput: entrada };
    return { behavior: 'deny', message: 'Só é possível abrir endereços enviados pelo usuário ou que apareceram em uma busca. Use WebSearch antes.' };
};

const DESCRICOES = {
    WebSearch: ({ query }) => `Pesquisando na internet: ${query}`,
    WebFetch: ({ url }) => `Lendo ${URL.canParse(url) ? new URL(url).hostname : 'uma página'}`,
    mcp__chats__buscar_chats: ({ consulta }) => (consulta ? `Procurando nas suas conversas: ${consulta}` : 'Olhando suas conversas recentes'),
    mcp__chats__ler_chat: () => 'Lendo uma conversa antiga sua',
    mcp__chats__sugerir_anotacao: () => 'Separando uma anotação',
    ...DESCRICOES_DE_ARQUIVOS,
};

export const descreverFerramenta = ({ name, input }) => DESCRICOES[name]?.(input ?? {}) ?? null;
