import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getSessionInfo, query } from '@anthropic-ai/claude-agent-sdk';
import { getAmbienteSemChave } from './ambiente.js';
import { getDocumentos } from './conhecimento.js';
import { criarDecisao } from './decisoes.js';
import { criarFerramentaDeComando } from './ferramentaComando.js';
import { criarFerramentasDeServidor } from './ferramentaServidor.js';
import { autorizarFerramenta, criarServidorDeChats, descreverFerramenta, registrarEnderecos } from './ferramentas.js';
import { criarServidorDeArquivos } from './ferramentasArquivos.js';
import { lerInstrucoes } from './instrucoes.js';
import { criarPersona } from './persona.js';

// Uma pasta só da Yulow: assim as sessões dela não se misturam com as do Claude Code neste projeto.
const PASTA_SESSOES = fileURLToPath(new URL('../dados/sessoes', import.meta.url));
await mkdir(PASTA_SESSOES, { recursive: true });

const MENSAGENS_DE_ERRO = {
    authentication_failed: 'Não encontrei o seu login do Claude. Abra um terminal, rode "claude" e depois "/login".',
    oauth_org_not_allowed: 'A sua organização não permite este acesso com a assinatura.',
    rate_limit: 'Você atingiu o limite de uso da sua assinatura. Tente de novo mais tarde.',
    overloaded: 'O Claude está sobrecarregado agora. Tente de novo em instantes.',
    model_not_found: 'O modelo configurado não está disponível na sua conta.',
};


const getTextoDoEvento = (event) => {
    const isTexto = event.type === 'content_block_delta' && event.delta.type === 'text_delta';
    return isTexto ? event.delta.text : '';
};

const BLOCOS = { imagem: 'image', pdf: 'document' };

const criarBloco = ({ tipo, mediaType, dados }) => ({ type: BLOCOS[tipo], source: { type: 'base64', media_type: mediaType, data: dados } });

// Imagem e PDF só chegam ao Claude dentro de uma mensagem com blocos; texto puro continua indo como string.
async function* criarMensagem({ prompt, arquivos }) {
    const content = [...arquivos.map(criarBloco), { type: 'text', text: prompt }];
    yield { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null };
}

const montarEntrada = ({ prompt, arquivos }) => (arquivos.length ? criarMensagem({ prompt, arquivos }) : prompt);

const FERRAMENTAS_DA_INTERNET = ['WebSearch', 'WebFetch'];

const getBlocos = (mensagem, tipo) => {
    const conteudo = mensagem.message?.content;
    return Array.isArray(conteudo) ? conteudo.filter(({ type }) => type === tipo) : [];
};

/** Diz se o Claude ainda tem a sessão guardada para retomar. */
export const existeSessao = async (sessionId) => {
    if (!sessionId) return false;
    try {
        return Boolean(await getSessionInfo(sessionId, { dir: PASTA_SESSOES }));
    } catch {
        return false;
    }
};

/**
 * Conversa com o Claude e devolve eventos { tipo: 'sessao' | 'ponto' | 'atividade' | 'texto' | 'internet' | 'anotacao' | 'fim' | 'erro' }.
 * Pedidos de aprovação, o que foi feito sem perguntar e o resultado de comandos saem por onEvento.
 * Com um projeto, as notas dele vão junto e o Claude pode sugerir anotações novas.
 * Em arquivos vêm as imagens e os PDFs, já em base64. modelo e esforco já vêm conferidos por escolherModelo.
 * onEvento recebe o que não pode esperar a vez no laço, como um pedido de aprovação: enquanto ele
 * espera o clique, o Claude não manda mensagens e o laço fica parado.
 */
export async function* conversar({ prompt, arquivos = [], sessionId, resumeSessionAt, modelo, esforco, conversaId, projeto, isEdicaoAutomatica = false, onEvento, abortController }) {
    registrarEnderecos(prompt);
    // A ferramenta só sugere: a sugestão vira evento para a tela, e quem grava é o usuário.
    const sugestoesDeAnotacao = [];
    const onSugerirAnotacao = projeto ? (texto) => sugestoesDeAnotacao.push(texto) : null;
    const turno = { isUsouInternet: false, isAlterouBuild: false };
    const { signal } = abortController;
    const decidir = criarDecisao({ isEdicaoAutomatica, turno, onEvento, signal });
    const executar = criarFerramentaDeComando({ decidir, onEvento, ambiente: getAmbienteSemChave(), signal });
    const servidores = criarFerramentasDeServidor({ decidir, onEvento, ambiente: getAmbienteSemChave(), signal });

    const mensagens = query({
        prompt: montarEntrada({ prompt, arquivos }),
        options: {
            abortController,
            resume: sessionId,
            // Ao editar uma pergunta, a sessão volta até a resposta anterior a ela; o resto é descartado.
            resumeSessionAt,
            cwd: PASTA_SESSOES,
            model: modelo,
            effort: esforco,
            systemPrompt: criarPersona({ documentos: await getDocumentos(), projeto, instrucoes: await lerInstrucoes() }),
            includePartialMessages: true,
            env: getAmbienteSemChave(),
            // Internet, memória, arquivos e comandos só pelas ferramentas da Yulow, que perguntam quando precisa.
            // Nada do Bash nem das ferramentas de arquivo do próprio SDK, que não passam por essas checagens.
            tools: FERRAMENTAS_DA_INTERNET,
            mcpServers: {
                chats: criarServidorDeChats({ conversaAtualId: conversaId, onSugerirAnotacao }),
                arquivos: criarServidorDeArquivos({ decidir, executar, servidores }),
            },
            canUseTool: autorizarFerramenta,
            settingSources: [],
            strictMcpConfig: true,
        },
    });

    let codigoErro = null;
    let hasTextoAntes = false;

    for await (const mensagem of mensagens) {
        while (sugestoesDeAnotacao.length) yield { tipo: 'anotacao', texto: sugestoesDeAnotacao.shift() };

        if (mensagem.type === 'system' && mensagem.subtype === 'init') {
            yield { tipo: 'sessao', sessionId: mensagem.session_id };
        }

        if (mensagem.type === 'stream_event') {
            const isTextoNovo = mensagem.event.type === 'content_block_start' && mensagem.event.content_block.type === 'text';
            // Depois de uma pesquisa, a fala continua em outro parágrafo.
            if (isTextoNovo && hasTextoAntes) yield { tipo: 'texto', texto: '\n\n' };

            const texto = getTextoDoEvento(mensagem.event);
            if (texto) {
                hasTextoAntes = true;
                yield { tipo: 'texto', texto };
            }
        }

        if (mensagem.type === 'assistant') {
            for (const bloco of getBlocos(mensagem, 'tool_use')) {
                // A página precisa saber: os scripts da pré-visualização desta resposta só rodam com o clique.
                if (FERRAMENTAS_DA_INTERNET.includes(bloco.name) && !turno.isUsouInternet) {
                    turno.isUsouInternet = true;
                    yield { tipo: 'internet' };
                }
                const atividade = descreverFerramenta(bloco);
                if (atividade) yield { tipo: 'atividade', texto: atividade };
            }
        }

        // O último registro de cada resposta é o ponto para onde a sessão volta se a pergunta seguinte for editada.
        if ((mensagem.type === 'assistant' || mensagem.type === 'user') && mensagem.uuid) yield { tipo: 'ponto', uuid: mensagem.uuid };

        if (mensagem.type === 'user') {
            getBlocos(mensagem, 'tool_result').forEach(({ content }) => registrarEnderecos(content));
        }

        if (mensagem.type === 'assistant' && mensagem.error) {
            codigoErro = mensagem.error;
        }

        if (mensagem.type === 'result') {
            const hasErro = mensagem.is_error || codigoErro;
            yield hasErro
                ? { tipo: 'erro', mensagem: MENSAGENS_DE_ERRO[codigoErro] ?? 'O Claude não conseguiu responder. Tente de novo.' }
                : { tipo: 'fim' };
            return;
        }
    }
}
