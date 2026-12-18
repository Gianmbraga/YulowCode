import { getDocumentos, prepararDocumento } from './conhecimento.js';
import { lerTodasConversas } from './conversas.js';
import { lerNotas, lerProjetos } from './projetos.js';
import { formatarHistorico } from './prompt.js';

const getTipoConversa = (projeto) => (projeto ? `conversa no YulowCode, projeto ${projeto.nome}` : 'conversa no YulowCode');

const criarDocumentoDaConversa = ({ id, titulo, atualizadaEm, mensagens }, projeto) => prepararDocumento({
    id,
    tipo: getTipoConversa(projeto),
    titulo,
    data: atualizadaEm.slice(0, 10),
    texto: formatarHistorico(mensagens, { isComAnexos: true }),
});

const criarDocumentoDasNotas = async (projeto) => prepararDocumento({
    id: projeto.id,
    tipo: 'notas de projeto',
    titulo: `Notas do projeto ${projeto.nome}`,
    data: projeto.criadoEm.slice(0, 10),
    texto: await lerNotas(projeto),
});

/**
 * Tudo em que a Yulow pode procurar: a pasta conhecimento/, as conversas salvas e as notas dos projetos.
 * A conversa aberta fica de fora, porque ela já está no contexto.
 */
export const getMemoria = async ({ conversaAtualId }) => {
    const [conversas, projetos, documentos] = await Promise.all([lerTodasConversas(), lerProjetos(), getDocumentos()]);
    const porId = new Map(projetos.map((projeto) => [projeto.id, projeto]));
    const outrasConversas = conversas
        .filter(({ id }) => id !== conversaAtualId)
        .map((conversa) => criarDocumentoDaConversa(conversa, porId.get(conversa.projetoId)));
    const notas = (await Promise.all(projetos.map(criarDocumentoDasNotas))).filter(({ texto }) => texto.trim());
    return [...outrasConversas, ...notas, ...documentos].sort((a, b) => b.data.localeCompare(a.data));
};
