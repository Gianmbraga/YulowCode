import { execFile } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const executar = promisify(execFile);
const PASTA = process.env.YULOWCODE_CONHECIMENTO || fileURLToPath(new URL('../conhecimento', import.meta.url));
// O tar do Windows lê .zip; o do Git, não.
const TAR = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
const TAMANHO_PAGINA = 12_000;
const MARGEM_TRECHO = 160;
const TRECHOS_POR_CHAT = 3;

const VAZIO = { assinatura: '', documentos: [] };
let cache = VAZIO;

export const simplificar = (texto) => texto.normalize('NFC').replace(/[\u00c0-\u024f]/g, (letra) => letra.normalize('NFD')[0]).toLowerCase();
const getLista = (valor) => (Array.isArray(valor) ? valor : []);
const getDia = (data) => (typeof data === 'string' ? data.slice(0, 10) : '');

const lerZip = async (arquivo) => {
    const opcoes = { maxBuffer: Infinity, windowsHide: true };
    const { stdout } = await executar(TAR, ['-tf', arquivo], opcoes);
    const nomes = stdout.split(/\r?\n/).filter((nome) => nome.endsWith('.json'));
    return Promise.all(nomes.map(async (nome) => (await executar(TAR, ['-xOf', arquivo, nome], opcoes)).stdout));
};

const getTextoDaMensagem = ({ sender, text, content, attachments }) => {
    const blocos = getLista(content).filter(({ type }) => type === 'text').map((bloco) => bloco.text);
    const anexos = getLista(attachments).map((anexo) => anexo.extracted_content && `[Anexo ${anexo.file_name ?? ''}]\n${anexo.extracted_content}`);
    const corpo = [blocos.join('\n').trim() || text, ...anexos].filter(Boolean).join('\n');
    return corpo && `${sender === 'human' ? 'Usuário' : 'Claude'}: ${corpo}`;
};

const criarConversa = (item) => ({
    id: item.uuid,
    tipo: 'conversa',
    titulo: item.name || 'Conversa sem título',
    data: getDia(item.updated_at ?? item.created_at),
    texto: item.chat_messages.map(getTextoDaMensagem).filter(Boolean).join('\n\n'),
});

const criarProjeto = (item) => ({
    id: item.uuid,
    tipo: 'projeto',
    titulo: item.name || 'Projeto sem título',
    data: getDia(item.updated_at ?? item.created_at),
    texto: [item.description, item.prompt_template, ...getLista(item.docs).map((doc) => `[Arquivo ${doc.filename ?? ''}]\n${doc.content ?? ''}`)].filter(Boolean).join('\n\n'),
});

const criarDocumento = (item) => {
    if (!item || typeof item !== 'object') return null;
    if (Array.isArray(item.chat_messages)) return criarConversa(item);
    if (Array.isArray(item.docs) || typeof item.prompt_template === 'string') return criarProjeto(item);
    if (typeof item.conversations_memory === 'string') return { id: 'memoria', tipo: 'memória', titulo: 'O que o Claude lembra de você', data: '', texto: item.conversations_memory };
    return null;
};

const interpretarJson = (texto) => {
    const dados = JSON.parse(texto);
    return (Array.isArray(dados) ? dados : [dados]).map(criarDocumento).filter((documento) => documento?.id && documento.texto);
};

const lerArquivo = async ({ nome, caminho, data }) => {
    if (nome.endsWith('.zip')) return (await lerZip(caminho)).flatMap(interpretarJson);
    const texto = await readFile(caminho, 'utf8');
    if (nome.endsWith('.json')) return interpretarJson(texto);
    return [{ id: nome, tipo: 'anotação', titulo: nome, data, texto }];
};

const listarArquivos = async () => {
    const nomes = await readdir(PASTA).catch(() => []);
    const validos = nomes.filter((nome) => /\.(zip|json|md|txt)$/i.test(nome) && nome !== 'LEIA-ME.md');
    return Promise.all(validos.map(async (nome) => {
        const caminho = path.join(PASTA, nome);
        const { mtimeMs, mtime, size } = await stat(caminho);
        return { nome, caminho, mtimeMs, size, data: mtime.toISOString().slice(0, 10) };
    }));
};

// Um arquivo com problema não pode derrubar o chat nem esconder os outros.
const lerComAviso = async (arquivo) => {
    try {
        return await lerArquivo(arquivo);
    } catch (erro) {
        console.error(`Não consegui ler ${arquivo.nome} da pasta conhecimento: ${erro.message.slice(0, 200)}`);
        return [];
    }
};

/** Prepara o texto em que a busca procura. Vale para qualquer documento, inclusive as conversas do YulowCode. */
export const prepararDocumento = (documento) => ({ ...documento, busca: simplificar(`${documento.titulo}\n${documento.texto}`) });

/** Lê a pasta conhecimento/ e só processa de novo quando algum arquivo muda. */
export const getDocumentos = async () => {
    const arquivos = (await listarArquivos()).sort((a, b) => a.mtimeMs - b.mtimeMs);
    const assinatura = JSON.stringify(arquivos);
    if (assinatura === cache.assinatura) return cache.documentos;

    const porId = new Map();
    for (const documento of (await Promise.all(arquivos.map(lerComAviso))).flat()) {
        // Exportações repetidas trazem o mesmo chat: vale a versão mais recente.
        const isMaisNovo = documento.data >= (porId.get(documento.id)?.data ?? '');
        if (isMaisNovo) porId.set(documento.id, prepararDocumento(documento));
    }
    cache = { assinatura, documentos: [...porId.values()].sort((a, b) => b.data.localeCompare(a.data)) };
    return cache.documentos;
};

const getTrecho = ({ titulo, texto }, posicao) => {
    const completo = `${titulo}\n${texto}`;
    return completo.slice(Math.max(0, posicao - MARGEM_TRECHO), posicao + MARGEM_TRECHO).replace(/\s+/g, ' ').trim();
};

/** Procura por palavras, sem ligar para acento ou maiúscula. Sem palavras, devolve os mais recentes. */
export const buscar = (documentos, consulta, limite = 8) => {
    const termos = [...new Set(simplificar(consulta).split(/[^\p{L}\p{N}_#+.-]+/u).filter((termo) => termo.length > 1))];
    if (!termos.length) return documentos.slice(0, limite).map((documento) => ({ documento, trechos: [] }));

    return documentos
        .map((documento) => {
            const achados = termos.filter((termo) => documento.busca.includes(termo));
            const noTitulo = achados.filter((termo) => simplificar(documento.titulo).includes(termo)).length;
            return { documento, achados, pontos: achados.length + noTitulo };
        })
        .filter(({ achados }) => achados.length)
        .sort((a, b) => b.pontos - a.pontos)
        .slice(0, limite)
        .map(({ documento, achados }) => ({
            documento,
            trechos: achados.slice(0, TRECHOS_POR_CHAT).map((termo) => getTrecho(documento, documento.busca.lastIndexOf(termo))),
        }));
};

export const lerPagina = ({ texto }, pagina) => ({
    conteudo: texto.slice((pagina - 1) * TAMANHO_PAGINA, pagina * TAMANHO_PAGINA),
    totalPaginas: Math.max(1, Math.ceil(texto.length / TAMANHO_PAGINA)),
});
