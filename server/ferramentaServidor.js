import { randomUUID } from 'node:crypto';
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { avaliarServidor } from './comandos.js';
import { criarFerramentaDeNavegador } from './ferramentaNavegador.js';
import { validarPasta } from './ferramentaComando.js';
import { descrever, esperarSubir, getServidor, iniciarServidor, lerLog, listarServidores, pararServidor } from './servidoresDev.js';
import { escolherNode } from './versaoNode.js';

const TEMPO_PARA_SUBIR_MS = 15_000;
const TEMPO_DA_CONFERENCIA_MS = 10_000;
const CAMINHO_DA_PAGINA = /^\/(?!\/)[^\s\\]{0,200}$/;

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });

const ESTADOS = {
    rodando: 'rodando',
    parado: 'parado',
    caiu: 'caiu sozinho',
};

const descreverServidor = ({ id, comando, pasta, endereco, estado, codigo }) => [
    `Servidor ${id}: \`${comando}\` em ${pasta}, ${ESTADOS[estado]}${estado === 'caiu' ? ` (código ${codigo})` : ''}.`,
    endereco ? `Endereço: ${endereco}` : 'Nenhum endereço apareceu no log ainda.',
].join('\n');

const descreverLog = ({ texto, isCortado }) => (texto ? `${isCortado ? '[... linhas anteriores cortadas]\n' : ''}${texto}` : '(log vazio)');

const SEM_SERVIDOR = 'Não achei esse servidor. Use o id que iniciar_servidor devolveu.';

const iniciar = ({ decidir, onEvento, ambiente, signal }) => tool(
    'iniciar_servidor',
    'Sobe em segundo plano um servidor de desenvolvimento ou modo watch (npm run dev, npm start, dotnet watch, ng serve) na pasta de um projeto e devolve o id, o endereço e as primeiras linhas do log. O servidor continua rodando depois da resposta, para o usuário usar o app. Na mesma pasta, devolve o que já está rodando. O usuário pode precisar aprovar antes.',
    {
        comando: z.string().min(1).max(500),
        pasta: z.string().describe('Pasta completa do projeto, por exemplo C:\\Projetos\\app'),
        versao_node: z.string().optional().describe('Só se o usuário pedir uma versão, por exemplo 16'),
    },
    async ({ comando, pasta: entrada, versao_node: pedida }) => {
        const pasta = await validarPasta(entrada);
        if (pasta.erro) return responder(pasta.erro);
        const { erro, isSeguro } = avaliarServidor(comando);
        if (erro) return responder(erro);

        const node = await escolherNode({ pasta: pasta.caminho, pedida });
        if (node?.erro) return responder(node.erro);
        const operacao = { acao: 'servidor', comando: comando.trim(), caminho: pasta.caminho, node: node?.versao ?? null };
        const { id, isAprovada } = await decidir(operacao, { isSeguro });
        if (!isAprovada) return responder('O usuário recusou o servidor. Nada foi iniciado. Pergunte o que ele prefere.');

        const inicio = iniciarServidor({ comando: operacao.comando, pasta: pasta.caminho, node, ambiente });
        if (inicio.erro) {
            onEvento({ tipo: 'resultado', id, isFalhou: true, saida: inicio.erro });
            return responder(inicio.erro);
        }
        const { servidor, isReaproveitado } = inicio;
        await esperarSubir(servidor, { tempoMs: TEMPO_PARA_SUBIR_MS, signal });
        const log = lerLog(servidor, { linhas: 40, isApenasNovas: true });
        onEvento({ tipo: 'resultado', id, servidor: descrever(servidor), isReaproveitado, saida: log.texto });
        return responder([
            isReaproveitado ? 'Já havia um servidor rodando nessa pasta; usei ele.' : '',
            descreverServidor(servidor),
            `Log até agora:\n${descreverLog(log)}`,
        ].filter(Boolean).join('\n\n'));
    },
);

const lerLogDoServidor = () => tool(
    'ler_log_servidor',
    'Lê o log de um servidor iniciado por iniciar_servidor. Com apenas_novas, só as linhas que chegaram desde a última leitura: use depois de alterar um arquivo para ver se recompilou ou deu erro. Sem id, lista os servidores.',
    {
        servidor: z.string().optional().describe('O id devolvido por iniciar_servidor'),
        apenas_novas: z.boolean().optional(),
        linhas: z.number().int().min(1).max(400).optional().describe('Quantas linhas do fim, até 400. Padrão 80'),
    },
    async ({ servidor: id, apenas_novas: isApenasNovas = false, linhas = 80 }) => {
        if (!id) {
            const lista = listarServidores();
            return responder(lista.length ? lista.map(descreverServidor).join('\n\n') : 'Nenhum servidor iniciado.');
        }
        const servidor = getServidor(id);
        if (!servidor) return responder(SEM_SERVIDOR);
        return responder(`${descreverServidor(servidor)}\n\n${descreverLog(lerLog(servidor, { linhas, isApenasNovas }))}`);
    },
);

// Parar não pergunta: só vale para servidores que ela mesma subiu, e o pior caso é o usuário subir de novo.
const parar = ({ onEvento }) => tool(
    'parar_servidor',
    'Para um servidor iniciado por iniciar_servidor e os processos filhos dele. Não pede aprovação.',
    { servidor: z.string().describe('O id devolvido por iniciar_servidor') },
    async ({ servidor: id }) => {
        const servidor = getServidor(id);
        if (!servidor) return responder(SEM_SERVIDOR);
        if (servidor.estado !== 'rodando') return responder(`Esse servidor já não está rodando (${ESTADOS[servidor.estado]}).`);
        await pararServidor(servidor);
        const { texto } = lerLog(servidor, { linhas: 20 });
        onEvento({ tipo: 'edicao', id: randomUUID(), acao: 'parar', comando: servidor.comando, caminho: servidor.pasta, saida: texto });
        return responder(`Parei o servidor \`${servidor.comando}\` em ${servidor.pasta}.`);
    },
);

const lerConferencia = async (url, signal) => {
    const resposta = await fetch(url, { redirect: 'manual', signal: AbortSignal.any([signal, AbortSignal.timeout(TEMPO_DA_CONFERENCIA_MS)]) });
    // Só o tamanho: o conteúdo da página não volta para o Claude.
    const tamanho = (await resposta.arrayBuffer()).byteLength;
    return [
        `${resposta.status} ${resposta.statusText}`.trim(),
        resposta.headers.get('content-type') ? `Tipo: ${resposta.headers.get('content-type')}` : '',
        resposta.headers.get('location') ? `Redireciona para: ${resposta.headers.get('location')}` : '',
        `Tamanho: ${tamanho} bytes`,
    ].filter(Boolean).join('\n');
};

// Só a porta de um servidor que ela subiu, no próprio computador: não serve para chegar a outros serviços.
const conferir = ({ signal }) => tool(
    'conferir_endereco',
    'Acessa uma página de um servidor iniciado por iniciar_servidor e diz se respondeu com sucesso ou erro (código HTTP, tipo e tamanho), sem trazer o conteúdo. Use para conferir se o app sobe de verdade depois de compilar, por exemplo se não dá erro 500.',
    {
        servidor: z.string().describe('O id devolvido por iniciar_servidor'),
        caminho: z.string().optional().describe('Caminho da página, começando com /, por exemplo /login. Padrão /'),
    },
    async ({ servidor: id, caminho = '/' }) => {
        const servidor = getServidor(id);
        if (!servidor) return responder(SEM_SERVIDOR);
        if (servidor.estado !== 'rodando') return responder(`Esse servidor não está rodando (${ESTADOS[servidor.estado]}). Leia o log para ver o motivo.`);
        if (!servidor.porta) return responder('Ainda não apareceu um endereço no log desse servidor. Leia o log e tente de novo daqui a pouco.');
        if (!CAMINHO_DA_PAGINA.test(caminho)) return responder('O caminho precisa começar com / e não pode ter espaços, por exemplo /login.');
        const url = `http://localhost:${servidor.porta}${caminho}`;
        try {
            return responder(`${url}\n${await lerConferencia(url, signal)}`);
        } catch (erro) {
            return responder(`${url}\nNão respondeu: ${erro.name === 'TimeoutError' ? 'passou de 10 segundos' : erro.cause?.code ?? erro.message}.`);
        }
    },
);

/** As ferramentas de servidores de desenvolvimento, com o print da página no navegador. decidir pergunta ao usuário antes de subir, como nos comandos. */
export const criarFerramentasDeServidor = ({ decidir, onEvento, ambiente, signal }) => [
    iniciar({ decidir, onEvento, ambiente, signal }),
    lerLogDoServidor(),
    parar({ onEvento }),
    conferir({ signal }),
    criarFerramentaDeNavegador({ signal }),
];
