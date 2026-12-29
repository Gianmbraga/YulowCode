/** Agrupa por projeto, na ordem da conversa mais recente de cada um. As avulsas ficam no fim. */
export const agruparConversas = ({ conversas, projetos }) => {
    const nomes = new Map(projetos.map(({ id, nome }) => [id, nome]));
    const grupos = new Map();

    conversas.forEach((conversa) => {
        // Conversa de um projeto apagado volta a ser avulsa.
        const chave = nomes.has(conversa.projetoId) ? conversa.projetoId : null;
        if (!grupos.has(chave)) grupos.set(chave, { id: chave, nome: nomes.get(chave) ?? 'Avulsas', conversas: [] });
        grupos.get(chave).conversas.push(conversa);
    });

    const avulsas = grupos.get(null);
    grupos.delete(null);
    return avulsas ? [...grupos.values(), avulsas] : [...grupos.values()];
};

/** Marca uma ação do computador como desfeita, na mensagem em que ela aparece. */
export const marcarDesfeita = (acaoId) => (mensagem) => (mensagem.acoes
    ? { ...mensagem, acoes: mensagem.acoes.map((acao) => (acao.id === acaoId ? { ...acao, estado: 'desfeita' } : acao)) }
    : mensagem);

/** O índice da última pergunta do usuário, ou -1. */
export const getUltimaPergunta = (mensagens) => mensagens.findLastIndex(({ autor }) => autor === 'voce');

// Editar descarta as respostas seguintes, mas o que elas mudaram nos arquivos fica: vale avisar.
export const hasAcoesDepois = (mensagens, indice) => mensagens.slice(indice).some(({ acoes = [] }) => acoes.some(({ estado }) => estado === 'aplicada'));

const simplificar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** As conversas cujo título tem todas as palavras da busca, sem ligar para acento ou maiúscula. */
export const filtrarPorTitulo = (conversas, busca) => {
    const termos = simplificar(busca).split(/\s+/).filter(Boolean);
    if (!termos.length) return conversas;
    return conversas.filter(({ titulo }) => termos.every((termo) => simplificar(titulo).includes(termo)));
};
