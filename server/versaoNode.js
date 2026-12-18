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
    if (!process.env.NVM_HOME) return [];
    const pastas = await readdir(process.env.NVM_HOME).catch(() => []);
    return pastas
        .filter((nome) => /^v\d+\.\d+\.\d+$/.test(nome))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
};

const getMaior = (versao) => Number(versao.replace(/^v/, '').split('.')[0]);

// ">=14" aceita a mais nova instalada; "16", "^16", "~16.20" e "16.x" pedem a 16.
const escolher = (pedido, instaladas) => {
    const texto = String(pedido).trim().toLowerCase();
    if (texto === 'lts' || texto === 'node' || texto.startsWith('lts/')) return instaladas[0];
    const numero = texto.match(/\d+/);
    if (!numero) return null;
    if (texto.startsWith('>')) return instaladas.find((versao) => getMaior(versao) >= Number(numero[0]));
    return instaladas.find((versao) => getMaior(versao) === Number(numero[0]));
};

/**
 * A versão do Node para um comando: a pedida pela Yulow, a do .nvmrc, a do "engines" do package.json
 * ou a 22. Devolve { versao, pasta } de uma instalada no nvm, ou null sem nvm.
 */
export const escolherNode = async ({ pasta, pedida }) => {
    const instaladas = await getInstaladas();
    if (!instaladas.length) return null;
    const pedido = pedida ?? await procurarAcima(pasta, lerNvmrc) ?? await procurarAcima(pasta, lerEngines);
    const versao = (pedido && escolher(pedido, instaladas)) ?? escolher(VERSAO_PADRAO, instaladas) ?? instaladas[0];
    return { versao, pasta: path.join(process.env.NVM_HOME, versao) };
};
