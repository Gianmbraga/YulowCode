const TAG_ABRE = '<sugestoes>';
const TAG_FECHA = '</sugestoes>';

// Durante a transmissão a tag pode chegar cortada ("<suges"), e não deve aparecer na tela.
const removerTagCortada = (texto) => {
    const inicio = texto.lastIndexOf('<');
    const isTagCortada = inicio !== -1 && TAG_ABRE.startsWith(texto.slice(inicio));
    return isTagCortada ? texto.slice(0, inicio) : texto;
};

/** Separa a fala da lista de sugestões que o Claude escreve no fim da resposta. */
export const separarResposta = (resposta) => {
    const inicio = resposta.lastIndexOf(TAG_ABRE);
    if (inicio === -1) return { fala: removerTagCortada(resposta), sugestoes: [] };

    const sugestoes = resposta
        .slice(inicio + TAG_ABRE.length)
        .split(TAG_FECHA)[0]
        .split('\n')
        .map((linha) => linha.replace(/^[-*\s]+/, '').trim())
        .filter(Boolean)
        .slice(0, 3);

    return { fala: resposta.slice(0, inicio).trimEnd(), sugestoes };
};
