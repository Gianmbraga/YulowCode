import { carregarAnexos, isBinario } from './anexos.js';
import { existeSessao } from './chat.js';
import { juntarHistorico, lerPergunta, montarPrompt } from './prompt.js';

// O que o usuário desfez depois da última resposta: sem isso, a Yulow acharia que a alteração continua lá.
const juntarAvisos = ({ avisos = [], prompt }) => (avisos.length
    ? `[Aviso do YulowCode: depois da sua última resposta, o usuário desfez ${avisos.join('; ')}. Esses arquivos voltaram a ser como eram antes.]\n\n${prompt}`
    : prompt);

const isPedidoDeEdicao = (pedido) => pedido.editarDesde !== undefined && pedido.editarDesde !== null;

// Só dá para editar uma pergunta que existe na conversa, pelo índice dela na lista de mensagens.
const getIndiceEditavel = ({ pedido, conversa }) => {
    const indice = pedido.editarDesde;
    if (!conversa || !Number.isInteger(indice)) return null;
    return conversa.mensagens[indice]?.autor === 'voce' ? indice : null;
};

/**
 * De onde a sessão do Claude continua. Numa pergunta nova, do fim. Ao editar, do último registro da
 * resposta anterior à pergunta editada, e a primeira pergunta recomeça do zero. Se a sessão sumiu ou a
 * resposta anterior não guardou esse ponto, começa uma sessão nova levando o histórico que fica.
 */
const prepararSessao = async ({ conversa, manterAte, prompt }) => {
    if (!conversa || manterAte === 0) return { prompt };
    const isEdicao = manterAte !== null;
    const mantidas = isEdicao ? conversa.mensagens.slice(0, manterAte) : conversa.mensagens;
    const ponto = isEdicao ? mantidas.at(-1)?.pontoDaSessao : undefined;
    const isRetomavel = (await existeSessao(conversa.sessionId)) && (!isEdicao || Boolean(ponto));
    if (isRetomavel) return { prompt, sessionId: conversa.sessionId, resumeSessionAt: ponto };
    return { prompt: juntarHistorico({ mensagens: mantidas, prompt }) };
};

/**
 * Lê o pedido de /api/chat: uma pergunta nova, ou a edição de uma pergunta salva (editarDesde), que mantém
 * os anexos dela. Devolve { pergunta, arquivos, manterAte, envio }, ou { erro }.
 */
export const lerPedidoDeChat = async ({ pedido, conversa }) => {
    const isEdicao = isPedidoDeEdicao(pedido);
    const manterAte = isEdicao ? getIndiceEditavel({ pedido, conversa }) : null;
    if (isEdicao && manterAte === null) return { erro: 'Essa pergunta não existe mais nesta conversa.' };

    const original = isEdicao ? conversa.mensagens[manterAte] : null;
    const pergunta = original ? { texto: lerPergunta(pedido).texto, anexos: original.anexos ?? [] } : lerPergunta(pedido);
    const prompt = montarPrompt(pergunta);
    if (!prompt) return { erro: 'Escreva uma mensagem.' };

    const arquivos = original ? await carregarAnexos(pergunta.anexos) : pergunta.anexos.filter(isBinario);
    const envio = await prepararSessao({ conversa, manterAte, prompt: juntarAvisos({ avisos: conversa?.avisos, prompt }) });
    return { pergunta, arquivos, manterAte, envio };
};
