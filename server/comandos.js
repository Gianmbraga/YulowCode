import { spawn } from 'node:child_process';

const TEMPO_MAXIMO_MS = 10 * 60 * 1000;
const TAMANHO_DA_SAIDA = 12_000;

// Nunca rodam, nem com o clique do usuário: o estrago seria grande demais para um engano.
const PROIBIDOS = [
    /\bformat(-volume)?\b/i, /\bdiskpart\b/i, /\bbcdedit\b/i, /\bshutdown\b/i, /\b(stop|restart)-computer\b/i,
    /\breg(\.exe)?\s+(add|delete|import|load|restore|copy)\b/i, /\b(set|new|remove)-itemproperty\b.*hk(lm|cu)/i,
    /\bvssadmin\b.*\bdelete\b/i, /\bcipher\b.*\/w/i, /\bset-executionpolicy\b/i,
    /\b(rd|rmdir|del|erase|rm|remove-item)\b[^&|;]*\s[a-z]:\\?\*?\s*($|["'&|;])/i,
    /\brm\s+-[a-z]*r[a-z]*f?\s+\/(\s|$)/i,
];

// Rodam sem parar: a Yulow ficaria esperando até o tempo acabar. Esses vão por iniciar_servidor.
const SEM_FIM = [
    /^(npm|pnpm|yarn)\s+(run\s+)?(dev|start|serve|watch)\b/i, /^npm\s+start\b/i,
    /^dotnet\s+watch\b/i, /^npx\s+(vite|next\s+dev|nodemon)\b/i, /^ng\s+serve\b/i,
];

const SEM_OPERADORES = /^[^&|;<>`$%^\r\n()]+$/;
const ARGUMENTOS = String.raw`(\s+[\w.:/\\=@-]+)*`;
const SCRIPTS_SEGUROS = '(build|test|lint|typecheck|type-check|check)';

// Com a chave ligada, estes rodam sem perguntar: compilam, testam ou só mostram o estado do projeto.
const SEGUROS = [
    new RegExp(`^(npm|pnpm|yarn)\\s+run\\s+${SCRIPTS_SEGUROS}${ARGUMENTOS}$`, 'i'),
    new RegExp(`^(npm|pnpm|yarn)\\s+${SCRIPTS_SEGUROS}${ARGUMENTOS}$`, 'i'),
    /^(npm\s+(install|i|ci)|pnpm\s+install|yarn(\s+install)?)$/i,
    /^npx\s+tsc(\s+--?[\w-]+(\s+[\w.\\/:-]+)?)*$/i,
    new RegExp(`^dotnet\\s+(build|test|restore)${ARGUMENTOS}$`, 'i'),
    new RegExp(`^git\\s+(status|diff|log)${ARGUMENTOS}$`, 'i'),
];

// Com a chave ligada, estes sobem como servidor sem perguntar: são os jeitos conhecidos de rodar o app em desenvolvimento.
const SERVIDORES_SEGUROS = [
    new RegExp(`^(npm|pnpm|yarn)\\s+(run\\s+)?(dev|start|serve)${ARGUMENTOS}$`, 'i'),
    new RegExp(`^dotnet\\s+(watch|run)${ARGUMENTOS}$`, 'i'),
    new RegExp(`^ng\\s+serve${ARGUMENTOS}$`, 'i'),
    new RegExp(`^npx\\s+vite${ARGUMENTOS}$`, 'i'),
];

const isSemOperadores = (texto) => SEM_OPERADORES.test(texto) && !/--output/i.test(texto);

/** Para iniciar_servidor: { erro } se não pode rodar de jeito nenhum, ou { isSeguro }. */
export const avaliarServidor = (comando) => {
    const texto = comando.trim();
    if (!texto) return { erro: 'Comando vazio.' };
    if (PROIBIDOS.some((regra) => regra.test(texto))) return { erro: 'Esse comando eu não rodo nem com aprovação: pode estragar o sistema ou apagar dados demais.' };
    return { isSeguro: isSemOperadores(texto) && SERVIDORES_SEGUROS.some((regra) => regra.test(texto)) };
};

/** Devolve { erro } se o comando não pode rodar de jeito nenhum, ou { isSeguro }. */
export const avaliarComando = (comando) => {
    const texto = comando.trim();
    if (!texto) return { erro: 'Comando vazio.' };
    if (PROIBIDOS.some((regra) => regra.test(texto))) return { erro: 'Esse comando eu não rodo nem com aprovação: pode estragar o sistema ou apagar dados demais.' };
    if (SEM_FIM.some((regra) => regra.test(texto))) return { erro: 'Esse comando fica rodando sem parar (servidor ou modo watch). Use iniciar_servidor, que roda em segundo plano.' };
    const isSeguro = isSemOperadores(texto) && SEGUROS.some((regra) => regra.test(texto));
    return { isSeguro };
};

const guardarFinal = (atual, pedaco) => (atual + pedaco).slice(-TAMANHO_DA_SAIDA * 2);

// Sem cores e sem os retornos de linha que as barras de progresso usam para se redesenhar.
export const limparSaida = (texto) => texto
    .replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '')
    .split('\n')
    .map((linha) => linha.split('\r').filter(Boolean).at(-1) ?? '')
    .join('\n')
    .trim();

const cortarInicio = (texto) => (texto.length > TAMANHO_DA_SAIDA ? `[... início cortado]\n${texto.slice(-TAMANHO_DA_SAIDA)}` : texto);

// No Windows, matar só o cmd deixaria o npm e o node rodando: o taskkill /T leva a árvore inteira.
export const encerrar = (processo) => {
    if (processo.exitCode !== null) return;
    spawn('taskkill', ['/pid', String(processo.pid), '/T', '/F'], { windowsHide: true });
};

// No Windows a variável pode se chamar Path ou PATH: fica uma só, com o Node escolhido na frente.
export const montarAmbiente = (ambiente, node) => {
    const chavePath = Object.keys(ambiente).find((chave) => chave.toLowerCase() === 'path');
    const { [chavePath]: caminhos = '', ...resto } = ambiente;
    // CI=true faz testes e instaladores rodarem uma vez só, sem esperar teclado.
    return { ...resto, PATH: node?.pasta ? `${node.pasta};${caminhos}` : caminhos, CI: 'true', FORCE_COLOR: '0', NO_COLOR: '1' };
};

/**
 * Roda o comando no cmd do Windows, na pasta e com o Node escolhidos. Devolve { codigo, saida, motivoDoFim }
 * com o final da saída, onde costumam estar os erros. Para ao abortar a conversa ou depois de 10 minutos.
 */
export const executarComando = ({ comando, pasta, node, ambiente, signal }) => new Promise((resolver) => {
    const env = montarAmbiente(ambiente, node);
    const processo = spawn('cmd.exe', ['/d', '/s', '/c', `"${comando}"`], { cwd: pasta, env, windowsHide: true, windowsVerbatimArguments: true, stdio: ['ignore', 'pipe', 'pipe'] });

    let saida = '';
    let motivoDoFim = null;
    const juntar = (pedaco) => { saida = guardarFinal(saida, pedaco.toString('utf8')); };
    processo.stdout.on('data', juntar);
    processo.stderr.on('data', juntar);

    const parar = (motivo) => () => {
        motivoDoFim = motivo;
        encerrar(processo);
    };
    const pararPorTempo = parar('tempo');
    const pararPorUsuario = parar('interrompido');
    const timer = setTimeout(pararPorTempo, TEMPO_MAXIMO_MS);
    signal.addEventListener('abort', pararPorUsuario, { once: true });

    const terminar = (codigo, erro) => {
        clearTimeout(timer);
        signal.removeEventListener('abort', pararPorUsuario);
        resolver({ codigo, saida: cortarInicio(limparSaida(erro ? `${saida}\n${erro.message}` : saida)), motivoDoFim });
    };
    processo.on('error', (erro) => terminar(-1, erro));
    processo.on('close', (codigo) => terminar(codigo ?? -1));
});
