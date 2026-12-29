import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { encerrar, limparSaida, montarAmbiente } from './comandos.js';

const MAXIMO_RODANDO = 3;
const MAXIMO_LINHAS = 2000;
const MAXIMO_GUARDADOS = 10;
// Só endereços do próprio computador: é o que a tela mostra como link e o que conferir_endereco acessa.
const ENDERECO = /\bhttps?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]):(\d{2,5})(?:\/[^\s'"<>]*)?/i;

const servidores = new Map();

const getRodando = () => [...servidores.values()].filter((servidor) => servidor.estado === 'rodando');

// 0.0.0.0 não abre no navegador: vira localhost.
const normalizarEndereco = (texto) => texto.replace('0.0.0.0', 'localhost').replace(/\/+$/, '');

const guardarLinha = (servidor, linha) => {
    servidor.linhas.push(linha);
    servidor.total += 1;
    if (servidor.linhas.length > MAXIMO_LINHAS) servidor.linhas.shift();
    if (servidor.endereco) return;
    const [encontrado, porta] = linha.match(ENDERECO) ?? [];
    if (!encontrado) return;
    servidor.endereco = normalizarEndereco(encontrado);
    servidor.porta = Number(porta);
};

// Chega em pedaços: só guarda a linha quando ela termina.
const receberPedaco = (servidor) => (pedaco) => {
    const partes = (servidor.pendente + pedaco.toString('utf8')).split('\n');
    servidor.pendente = partes.pop();
    partes.map(limparSaida).forEach((linha) => guardarLinha(servidor, linha));
};

// Os parados mais antigos saem da lista, para ela não crescer sem fim.
const esquecerAntigos = () => {
    const parados = [...servidores.values()].filter((servidor) => servidor.estado !== 'rodando');
    parados.slice(0, Math.max(0, parados.length - MAXIMO_GUARDADOS)).forEach(({ id }) => servidores.delete(id));
};

const terminar = (servidor) => (codigo) => {
    if (servidor.pendente) guardarLinha(servidor, limparSaida(servidor.pendente));
    servidor.pendente = '';
    servidor.codigo = codigo ?? -1;
    servidor.estado = servidor.isParadoPeloUsuario ? 'parado' : 'caiu';
    servidor.fim = Date.now();
    servidor.aoTerminar.forEach((avisar) => avisar());
    esquecerAntigos();
};

/** O servidor como a tela e as ferramentas veem, sem o processo. */
export const descrever = ({ id, comando, pasta, node, endereco, estado, codigo, inicio }) => ({ id, comando, pasta, node, endereco, estado, codigo, inicio });

export const listarServidores = () => [...servidores.values()].map(descrever).reverse();

export const getServidor = (id) => servidores.get(id) ?? null;

/**
 * Sobe o comando em segundo plano, na pasta e com o Node escolhidos. Fica rodando depois da resposta:
 * só para pelo parar_servidor, pelo botão na tela ou quando o YulowCode fecha.
 * Na mesma pasta, devolve o que já está rodando em vez de subir outro.
 */
export const iniciarServidor = ({ comando, pasta, node, ambiente }) => {
    const existente = getRodando().find((servidor) => servidor.pasta.toLowerCase() === pasta.toLowerCase());
    if (existente) return { servidor: existente, isReaproveitado: true };
    if (getRodando().length >= MAXIMO_RODANDO) return { erro: `Já há ${MAXIMO_RODANDO} servidores rodando. Pare um antes de subir outro.` };

    // BROWSER=none: o servidor não abre o navegador sozinho. Sem CI=true, que muda o jeito de alguns servidores.
    const { CI, ...env } = { ...montarAmbiente(ambiente, node), BROWSER: 'none' };
    const processo = spawn('cmd.exe', ['/d', '/s', '/c', `"${comando}"`], { cwd: pasta, env, windowsHide: true, windowsVerbatimArguments: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const servidor = {
        id: randomUUID(), comando, pasta, node: node?.versao ?? null, processo, inicio: Date.now(),
        estado: 'rodando', linhas: [], total: 0, lidoAte: 0, pendente: '', endereco: null, porta: null,
        codigo: null, isParadoPeloUsuario: false, aoTerminar: [],
    };
    servidores.set(servidor.id, servidor);
    processo.stdout.on('data', receberPedaco(servidor));
    processo.stderr.on('data', receberPedaco(servidor));
    processo.on('error', (erro) => guardarLinha(servidor, erro.message));
    processo.on('close', terminar(servidor));
    return { servidor, isReaproveitado: false };
};

/** Espera aparecer o endereço, o servidor cair ou o tempo acabar, o que vier primeiro. */
export const esperarSubir = (servidor, { tempoMs, signal }) => new Promise((resolver) => {
    const inicio = Date.now();
    const conferir = () => {
        const isPronto = servidor.endereco || servidor.estado !== 'rodando' || Date.now() - inicio >= tempoMs || signal?.aborted;
        if (!isPronto) return setTimeout(conferir, 250);
        return resolver();
    };
    conferir();
});

/**
 * As últimas linhas do log. Com isApenasNovas, só o que chegou desde a última leitura com essa opção.
 * Devolve { texto, isCortado } e marca o que foi lido.
 */
export const lerLog = (servidor, { linhas = 80, isApenasNovas = false } = {}) => {
    const primeiraGuardada = servidor.total - servidor.linhas.length;
    const desde = isApenasNovas ? Math.max(servidor.lidoAte, primeiraGuardada) : primeiraGuardada;
    const novas = servidor.linhas.slice(desde - primeiraGuardada);
    if (isApenasNovas) servidor.lidoAte = servidor.total;
    const escolhidas = novas.slice(-linhas);
    return { texto: escolhidas.join('\n'), isCortado: escolhidas.length < novas.length };
};

/** Para o servidor e os processos filhos. Resolve quando ele terminou, ou depois de 5 segundos. */
export const pararServidor = (servidor) => new Promise((resolver) => {
    if (servidor.estado !== 'rodando') return resolver();
    const timer = setTimeout(resolver, 5000);
    servidor.aoTerminar.push(() => {
        clearTimeout(timer);
        resolver();
    });
    servidor.isParadoPeloUsuario = true;
    encerrar(servidor.processo);
});

// Ao fechar, o Node não espera nada assíncrono: o taskkill precisa ser síncrono para não sobrar node.exe perdido.
const pararTodos = () => getRodando().forEach(({ processo }) => {
    if (processo.exitCode !== null) return;
    spawnSync('taskkill', ['/pid', String(processo.pid), '/T', '/F'], { windowsHide: true });
});

process.on('exit', pararTodos);
// Ctrl+C, fechar a janela do iniciar.cmd e desligar o Windows chegam como sinais.
['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach((sinal) => process.on(sinal, () => process.exit(0)));
