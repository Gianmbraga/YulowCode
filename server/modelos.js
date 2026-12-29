import { query } from '@anthropic-ai/claude-agent-sdk';
import { getAmbienteSemChave } from './ambiente.js';

const MODELO_PADRAO = 'claude-opus-5-5';
// Os modelos que aparecem na tela, na ordem; a conta pode ter outros, mas estes cobrem do rápido ao mais capaz.
const ESCOLHIDOS = ['default', 'sonnet', 'haiku', 'fable'];
const DESCRICOES = {
    default: 'O padrão: equilibrado para quase tudo',
    sonnet: 'Mais rápido, bom para tarefas simples',
    haiku: 'O mais rápido, para respostas curtas',
    fable: 'O mais capaz, mais lento e gasta mais do limite',
};
const SEM_LISTA = [{ valor: 'default', nome: 'Padrão', descricao: DESCRICOES.default, esforcos: [] }];

// Uma conversa que nunca manda mensagem: só serve para perguntar ao Claude Code quais modelos a conta tem.
async function* semMensagens() {
    await new Promise(() => {});
}

// "default" não tem nome próprio na lista: usa o do modelo para onde ele aponta, como "Opus 5.5".
const getNome = (modelo, todos) => (modelo.value === 'default'
    ? todos.find(({ value, resolvedModel }) => value !== 'default' && resolvedModel === modelo.resolvedModel)?.displayName ?? 'Padrão'
    : modelo.displayName);

const buscarModelos = async () => {
    const abortController = new AbortController();
    try {
        const consulta = query({ prompt: semMensagens(), options: { abortController, env: getAmbienteSemChave(), settingSources: [], tools: [] } });
        const todos = await consulta.supportedModels();
        return ESCOLHIDOS
            .map((valor) => todos.find(({ value }) => value === valor))
            .filter(Boolean)
            .map((modelo) => ({ valor: modelo.value, nome: getNome(modelo, todos), descricao: DESCRICOES[modelo.value], esforcos: modelo.supportedEffortLevels ?? [] }));
    } finally {
        abortController.abort();
    }
};

let pedido = null;

/** Os modelos que a conta pode usar, com os níveis de raciocínio de cada um. Busca uma vez por servidor aberto. */
export const listarModelos = () => {
    pedido ??= buscarModelos().catch((erro) => {
        console.error(erro);
        pedido = null;
        return SEM_LISTA;
    });
    return pedido;
};

/**
 * O modelo e o nível de raciocínio de um pedido, conferidos com a lista da conta: o que vier fora dela
 * vira o padrão. Devolve { modelo, esforco } prontos para o SDK.
 */
export const escolherModelo = async ({ modelo, esforco }) => {
    const escolhido = (await listarModelos()).find(({ valor }) => valor === modelo);
    const padrao = process.env.YULOWCODE_MODELO || MODELO_PADRAO;
    if (!escolhido) return { modelo: padrao, esforco: undefined };
    return {
        modelo: escolhido.valor === 'default' ? padrao : escolhido.valor,
        esforco: escolhido.esforcos.includes(esforco) ? esforco : undefined,
    };
};
