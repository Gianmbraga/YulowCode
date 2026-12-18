import { realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_DO_YULOWCODE = fileURLToPath(new URL('..', import.meta.url));

// Segredos ficam fora até da leitura: a Yulow lê páginas da internet, e uma delas poderia pedir para buscá-los.
const PASTAS_SECRETAS = ['.ssh', '.aws', '.azure', '.gnupg', '.kube', '.docker'];
const NOMES_SECRETOS = [
    /^\.env(\..*)?$/i, /\.(pem|key|pfx|p12|kdbx|keystore|jks)$/i, /^id_(rsa|dsa|ecdsa|ed25519)/i,
    /^credentials/i, /^\.git-credentials$/i, /^\.npmrc$/i, /^\.pypirc$/i, /^\.netrc$/i,
    // Logins e cookies salvos pelos navegadores.
    /^(login data|cookies|web data|local state)(-journal)?$/i,
];

// Gravar só fica fora das pastas do sistema e da memória da Yulow: as notas só mudam pelo clique em "Anotar".
const PASTAS_DO_SISTEMA = [process.env.SystemRoot ?? 'C:\\Windows', process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean);
const PASTAS_DA_MEMORIA = ['conhecimento', 'dados'].map((pasta) => path.join(RAIZ_DO_YULOWCODE, pasta));

// Nada para ler e só ruído na busca.
export const PASTAS_IGNORADAS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'bin', 'obj', '__pycache__', '.venv', 'venv']);

const isDentro = (caminho, pasta) => {
    const relativo = path.relative(pasta, caminho);
    return relativo === '' || (!relativo.startsWith('..') && !path.isAbsolute(relativo));
};

export const isSecreto = (caminho) => {
    const partes = path.resolve(caminho).split(path.sep);
    const nome = partes.at(-1);
    return partes.some((parte) => PASTAS_SECRETAS.includes(parte.toLowerCase())) || NOMES_SECRETOS.some((regra) => regra.test(nome));
};

// Um atalho (symlink) pode apontar para um segredo: confere também o destino real, quando o arquivo existe.
const getCaminhoReal = async (caminho) => {
    try {
        return await realpath(caminho);
    } catch {
        return caminho;
    }
};

/** Devolve { caminho } pronto para ler, ou { erro } explicando por que não pode. */
export const validarLeitura = async (entrada) => {
    if (typeof entrada !== 'string' || !path.isAbsolute(entrada)) return { erro: 'Use o caminho completo, por exemplo C:\\Projetos\\app\\src\\index.js.' };
    const caminho = path.resolve(entrada);
    const real = await getCaminhoReal(caminho);
    if (isSecreto(caminho) || isSecreto(real)) return { erro: 'Esse arquivo guarda senhas ou chaves, e fica fora do meu alcance.' };
    return { caminho: real };
};

/** Como validarLeitura, mas também fora das pastas do sistema e da memória da Yulow. */
export const validarEscrita = async (entrada) => {
    const leitura = await validarLeitura(entrada);
    if (leitura.erro) return leitura;
    if (PASTAS_DO_SISTEMA.some((pasta) => isDentro(leitura.caminho, pasta))) return { erro: 'Não altero arquivos do Windows nem de programas instalados.' };
    if (PASTAS_DA_MEMORIA.some((pasta) => isDentro(leitura.caminho, pasta))) return { erro: 'As conversas e notas só mudam pela tela do YulowCode.' };
    return leitura;
};
