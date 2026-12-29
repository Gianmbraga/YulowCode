import { stat } from 'node:fs/promises';
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { validarEscrita } from './caminhos.js';
import { avaliarComando, executarComando } from './comandos.js';
import { escolherNode } from './versaoNode.js';

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });

const FINS = {
    tempo: 'O comando passou de 10 minutos e foi interrompido.',
    interrompido: 'O usuário parou a conversa e o comando foi interrompido.',
};

const descreverFim = ({ codigo, saida, motivoDoFim }) => [
    FINS[motivoDoFim] ?? (codigo === 0 ? 'Terminou sem erro (código 0).' : `Terminou com erro (código ${codigo}).`),
    saida ? `Final da saída:\n${saida}` : 'Não mostrou nada na saída.',
].join('\n\n');

// A pasta segue as regras de gravação: um comando pode mudar arquivos ali.
export const validarPasta = async (entrada) => {
    const { caminho, erro } = await validarEscrita(entrada);
    if (erro) return { erro };
    const info = await stat(caminho).catch(() => null);
    return info?.isDirectory() ? { caminho } : { erro: 'Essa pasta não existe.' };
};

/**
 * executar_comando: roda build, testes, npm, dotnet, git e afins na pasta de um projeto.
 * decidir pergunta ao usuário quando precisa; onEvento leva o resultado para o cartão na tela.
 */
export const criarFerramentaDeComando = ({ decidir, onEvento, ambiente, signal }) => tool(
    'executar_comando',
    'Roda um comando do Windows (cmd) na pasta de um projeto do usuário e devolve o final da saída: npm run build, npm test, npm install, dotnet build, git status e afins. Use para testar o que você alterou. Não use para servidores ou modo watch, que nunca terminam. O usuário pode precisar aprovar antes. A versão do Node sai do .nvmrc ou do package.json do projeto, ou da versao_node pedida.',
    {
        comando: z.string().min(1).max(500),
        pasta: z.string().describe('Pasta completa onde rodar, por exemplo C:\\Projetos\\app'),
        versao_node: z.string().optional().describe('Só se o usuário pedir uma versão, por exemplo 16'),
    },
    async ({ comando, pasta: entrada, versao_node: pedida }) => {
        const pasta = await validarPasta(entrada);
        if (pasta.erro) return responder(pasta.erro);
        const { erro, isSeguro } = avaliarComando(comando);
        if (erro) return responder(erro);

        const node = await escolherNode({ pasta: pasta.caminho, pedida });
        if (node?.erro) return responder(node.erro);
        const operacao = { acao: 'comando', comando: comando.trim(), caminho: pasta.caminho, node: node?.versao ?? null };
        const { id, isAprovada } = await decidir(operacao, { isSeguro });
        if (!isAprovada) return responder('O usuário recusou o comando. Nada foi rodado. Pergunte o que ele prefere.');

        const resultado = await executarComando({ comando: operacao.comando, pasta: pasta.caminho, node, ambiente, signal });
        // O comando vai junto para a tela saber se foi um build ou teste, que a personagem comemora ou lamenta.
        onEvento({ tipo: 'resultado', id, comando: operacao.comando, ...resultado });
        return responder(descreverFim(resultado));
    },
);
