import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { criarPedido } from './aprovacoes.js';

// Arquivos que dizem o que um build ou teste roda. Mudá-los sem perguntar e depois rodar o build
// seria o mesmo que rodar qualquer comando sem aprovação.
const ARQUIVOS_DE_BUILD = [
    /^package\.json$/i, /^\.nvmrc$/i, /\.(csproj|sln|props|targets|vbproj|fsproj)$/i, /^nuget\.config$/i,
    /\.config\.(js|cjs|mjs|ts)$/i, /^\.?(babelrc|eslintrc)(\.(js|cjs|json))?$/i,
];

const isArquivoDeBuild = (caminho) => Boolean(caminho) && ARQUIVOS_DE_BUILD.some((regra) => regra.test(path.basename(caminho)));

/**
 * Por que perguntar ao usuário, ou null para seguir sem perguntar. Apagar sempre pergunta. O resto só
 * segue direto com a chave ligada e sem internet na resposta, porque uma página lida poderia ter pedido.
 * Comando, além disso, só se for da lista segura e se nenhum arquivo de build mudou sem perguntar.
 */
const getMotivo = ({ acao, isSeguro, isSubstituir }, { isEdicaoAutomatica, turno }) => {
    if (acao === 'apagar') return 'apagar';
    // Substituir um documento perde a formatação original: sempre pergunta, como apagar.
    if (acao === 'documento' && isSubstituir) return 'substituir';
    if (!isEdicaoAutomatica) return 'manual';
    if (turno.isUsouInternet) return 'internet';
    // Servidor roda o script do projeto como um comando: mesmas regras.
    const isComando = acao === 'comando' || acao === 'servidor';
    if (isComando && !isSeguro) return 'comando';
    if (isComando && turno.isAlterouBuild) return 'build';
    return null;
};

/**
 * Decide cada criação, edição, mudança de lugar, ida para a Lixeira, comando e servidor. Devolve { id, isAprovada }:
 * o id é o mesmo que a tela usa para mostrar o resultado depois.
 */
export const criarDecisao = ({ isEdicaoAutomatica, turno, onEvento, signal }) => async (operacao, { isSeguro = false } = {}) => {
    const motivo = getMotivo({ acao: operacao.acao, isSeguro, isSubstituir: operacao.isSubstituir }, { isEdicaoAutomatica, turno });

    if (!motivo) {
        const id = randomUUID();
        if (isArquivoDeBuild(operacao.caminho) || isArquivoDeBuild(operacao.destino)) turno.isAlterouBuild = true;
        onEvento({ tipo: 'edicao', id, ...operacao });
        return { id, isAprovada: true };
    }

    const { id, resposta } = criarPedido(signal);
    onEvento({ tipo: 'aprovacao', id, ...operacao, motivo: motivo === 'manual' ? null : motivo });
    const isAprovada = await resposta;
    // Avisa a tela também quando a recusa veio do tempo esgotado ou do Parar, sem clique.
    onEvento({ tipo: 'decisao', id, isAprovada });
    return { id, isAprovada };
};
