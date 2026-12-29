import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gravarComSeguranca } from './arquivos.js';
import { validarEscrita } from './caminhos.js';
import { FORMATO_ID } from './conversas.js';
import { mandarParaLixeira, mover } from './operacoesArquivos.js';

const PASTA = fileURLToPath(new URL('../dados/desfazer', import.meta.url));
const DIAS_GUARDADOS = 30;

const getArquivo = (id) => path.join(PASTA, `${id}.json`);
// Documentos (Word, Excel, PDF) são binários: o conteúdo de antes fica num arquivo à parte.
const getBinario = (id) => path.join(PASTA, `${id}.bin`);
const getHash = (texto) => createHash('sha256').update(texto).digest('hex');
const existe = (caminho) => stat(caminho).then(() => true, () => false);
const lerTexto = (caminho) => readFile(caminho, 'utf8').catch(() => null);

/**
 * Guarda o necessário para desfazer uma ação feita no computador: o conteúdo de antes de uma edição,
 * a marca do conteúdo gravado (para saber se o arquivo mudou depois) ou os dois caminhos de uma mudança de lugar.
 */
export const guardarCopia = ({ id, acao, caminho, destino = null, antes = null, depois = null }) => gravarComSeguranca(
    getArquivo(id),
    JSON.stringify({ acao, caminho, destino, antes, hashDepois: depois === null ? null : getHash(depois), criadaEm: new Date().toISOString() }),
);

/** Como guardarCopia, para um documento: antes é o conteúdo anterior em bytes, ou null se o arquivo era novo. */
export const guardarCopiaDeDocumento = async ({ id, caminho, antes, depois }) => {
    if (antes) await gravarComSeguranca(getBinario(id), antes);
    await gravarComSeguranca(getArquivo(id), JSON.stringify({
        acao: 'documento', caminho, hasAntes: Boolean(antes), hashDepois: getHash(depois), criadaEm: new Date().toISOString(),
    }));
};

const conferirDocumentoSemMudanca = async ({ caminho, hashDepois }) => {
    const atual = await readFile(caminho).catch(() => null);
    if (atual === null) return 'O arquivo não existe mais.';
    if (getHash(atual) !== hashDepois) return 'O arquivo mudou depois dessa alteração.';
    return null;
};

// Se o arquivo mudou depois da ação, voltar o conteúdo antigo apagaria o que veio depois.
const conferirSemMudanca = async ({ caminho, hashDepois }) => {
    const atual = await lerTexto(caminho);
    if (atual === null) return 'O arquivo não existe mais.';
    if (getHash(atual) !== hashDepois) return 'O arquivo mudou depois dessa alteração. Desfaça antes as alterações mais recentes nele.';
    return null;
};

const DESFAZER = {
    editar: async (copia) => {
        const erro = await conferirSemMudanca(copia);
        if (erro) return erro;
        await gravarComSeguranca(copia.caminho, copia.antes);
        return null;
    },
    // O arquivo criado vai para a Lixeira, como qualquer coisa apagada pelo YulowCode.
    criar: async (copia) => {
        const erro = await conferirSemMudanca(copia);
        if (erro) return erro;
        await mandarParaLixeira(copia.caminho);
        return null;
    },
    // Substituído: volta o conteúdo de antes. Criado do zero: vai para a Lixeira.
    documento: async (copia, id) => {
        const erro = await conferirDocumentoSemMudanca(copia);
        if (erro) return erro;
        if (!copia.hasAntes) {
            await mandarParaLixeira(copia.caminho);
            return null;
        }
        const antes = await readFile(getBinario(id)).catch(() => null);
        if (!antes) return 'A cópia de antes não existe mais.';
        await gravarComSeguranca(copia.caminho, antes);
        return null;
    },
    mover: async ({ caminho, destino }) => {
        if (!(await existe(destino))) return 'O arquivo não está mais no destino.';
        if (await existe(caminho)) return 'Já existe algo no lugar de onde ele saiu.';
        await mover({ caminho: destino, destino: caminho });
        return null;
    },
};

const DESCRICOES = {
    editar: ({ caminho }) => `a alteração em ${caminho}`,
    criar: ({ caminho }) => `a criação de ${caminho}`,
    documento: ({ caminho, hasAntes }) => (hasAntes ? `a substituição de ${caminho}` : `a criação de ${caminho}`),
    mover: ({ caminho, destino }) => `a mudança de ${caminho} para ${destino}`,
};

const lerCopia = async (id) => {
    if (!FORMATO_ID.test(String(id))) return null;
    const texto = await lerTexto(getArquivo(id));
    return texto && JSON.parse(texto);
};

// Os caminhos guardados passam de novo pelas regras de gravação, como se a ação fosse nova.
const validarCaminhos = async ({ caminho, destino }) => {
    const origem = await validarEscrita(caminho);
    if (origem.erro) return origem.erro;
    return destino ? (await validarEscrita(destino)).erro ?? null : null;
};

/** Desfaz uma ação pelo id dela. Devolve { descricao } do que foi desfeito, ou { erro }. */
export const desfazer = async (id) => {
    const copia = await lerCopia(id);
    if (!copia || !DESFAZER[copia.acao]) return { erro: 'Essa ação não pode mais ser desfeita.' };
    const erroDeCaminho = await validarCaminhos(copia);
    if (erroDeCaminho) return { erro: erroDeCaminho };

    const erro = await DESFAZER[copia.acao](copia, id);
    if (erro) return { erro };
    await rm(getArquivo(id), { force: true });
    await rm(getBinario(id), { force: true });
    return { descricao: DESCRICOES[copia.acao](copia) };
};

// As cópias guardam o conteúdo antigo dos arquivos: depois de um tempo, só ocupam espaço.
const limparCopiasAntigas = async () => {
    await mkdir(PASTA, { recursive: true });
    const limite = Date.now() - DIAS_GUARDADOS * 24 * 60 * 60 * 1000;
    for (const nome of await readdir(PASTA)) {
        const arquivo = path.join(PASTA, nome);
        const { mtimeMs } = await stat(arquivo);
        if (mtimeMs < limite) await rm(arquivo, { force: true });
    }
};

limparCopiasAntigas().catch(console.error);
