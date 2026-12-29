import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const VERSAO_PADRAO = 22;

const lerTexto = (caminho) => readFile(caminho, 'utf8').then((texto) => texto.trim(), () => null);

// Os projetos costumam ter o .nvmrc ou o package.json na raiz, acima da pasta onde o comando roda.
const procurarAcima = async (pasta, ler) => {
    for (let atual = pasta; ; atual = path.dirname(atual)) {
        const achado = await ler(atual);
        if (achado) return achado;
        if (path.dirname(atual) === atual) return null;
    }
};

const lerNvmrc = (pasta) => lerTexto(path.join(pasta, '.nvmrc'));

const lerEngines = async (pasta) => {
    const texto = await lerTexto(path.join(pasta, 'package.json'));
    if (!texto) return null;
    try {
        return JSON.parse(texto).engines?.node ?? null;
    } catch {
        return null;
    }
};

const getInstaladas = async () => {
    // Sem nvm, os comandos usam o Node do sistema, o mesmo que roda o YulowCode.
    if (!process.env.NVM_HOME) return [process.version];
    const pastas = await readdir(process.env.NVM_HOME).catch(() => []);
    return pastas
        .filter((nome) => /^v\d+\.\d+\.\d+$/.test(nome))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
};

const getMaior = (versao) => Number(versao.replace(/^v/, '').split('.')[0]);

// ">=14" aceita a mais nova instalada; "16", "^16", "~16.20" e "16.x" pedem a 16.
const escolherUma = (texto, instaladas) => {
    if (texto === 'lts' || texto === 'node' || texto.startsWith('lts/')) return instaladas[0];
    const numero = texto.match(/\d+/);
    if (!numero) return null;
    if (texto.startsWith('>')) return instaladas.find((versao) => getMaior(versao) >= Number(numero[0]));
    return instaladas.find((versao) => getMaior(versao) === Number(numero[0]));
};

// "14 || 16" aceita qualquer uma das duas.
const escolher = (pedido, instaladas) => String(pedido).toLowerCase().split('||')
    .map((parte) => escolherUma(parte.trim(), instaladas))
    .find(Boolean) ?? null;

// O que mandar instalar: o número pedido, ou a LTS quando o pedido não tem número.
const sugerirInstalacao = (pedido) => {
    const numero = String(pedido).match(/\d+/)?.[0];
    if (!process.env.NVM_HOME) return `instale o Node ${numero ?? 'LTS'} pelo site nodejs.org, ou instale o nvm-windows para ter várias versões`;
    return `rode \`nvm install ${numero ?? 'lts'}\` no terminal`;
};

const ORIGENS = { pedida: 'Na conversa foi pedido', nvmrc: 'O .nvmrc do projeto pede', engines: 'O campo engines do package.json pede' };

// Sem nvm não há outra versão para escolher: só instalando.
const getSaida = () => (process.env.NVM_HOME
    ? 'Avise o usuário; só rode com outra versão (versao_node) se ele pedir, sabendo que pode falhar.'
    : 'Avise o usuário.');

const lerPedido = async (pasta, pedida) => {
    if (pedida) return { pedido: pedida, origem: 'pedida' };
    const nvmrc = await procurarAcima(pasta, lerNvmrc);
    if (nvmrc) return { pedido: nvmrc, origem: 'nvmrc' };
    const engines = await procurarAcima(pasta, lerEngines);
    return engines ? { pedido: engines, origem: 'engines' } : { pedido: null, origem: null };
};

/**
 * A versão do Node para um comando: a pedida pela Yulow, a do .nvmrc, a do "engines" do package.json
 * ou a 22. Devolve { versao, pasta } de uma instalada no nvm, ou { versao, pasta: null } com o Node do sistema.
 * Quando o projeto pede uma versão que não está instalada, devolve { erro } em vez de rodar com outra:
 * um build na versão errada costuma falhar de um jeito que não explica o motivo.
 */
export const escolherNode = async ({ pasta, pedida }) => {
    const instaladas = await getInstaladas();
    if (!instaladas.length) return null;
    const { pedido, origem } = await lerPedido(pasta, pedida);
    const escolhida = pedido ? escolher(pedido, instaladas) : escolher(VERSAO_PADRAO, instaladas) ?? instaladas[0];
    if (!escolhida) {
        return { erro: `${ORIGENS[origem]} o Node "${pedido}", que não está instalado. Instaladas: ${instaladas.join(', ')}. Para instalar, ${sugerirInstalacao(pedido)}. Nada foi rodado. ${getSaida()}` };
    }
    if (!process.env.NVM_HOME) return { versao: escolhida, pasta: null };
    return { versao: escolhida, pasta: path.join(process.env.NVM_HOME, escolhida) };
};
