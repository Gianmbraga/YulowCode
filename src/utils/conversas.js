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
