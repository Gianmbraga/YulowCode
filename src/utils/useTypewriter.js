import { useEffect, useState } from 'react';

const INTERVALO_MS = 28;
const LETRAS_MINIMAS = 2;

/** Revela o texto aos poucos e acelera quando há muito texto acumulado. */
export const useTypewriter = (texto) => {
    const [visivel, setVisivel] = useState(0);
    const posicao = Math.min(visivel, texto.length);
    const isDigitando = posicao < texto.length;

    useEffect(() => {
        if (!texto) setVisivel(0);
    }, [texto]);

    useEffect(() => {
        if (!isDigitando) return undefined;
        const timer = setTimeout(() => {
            const passo = Math.max(LETRAS_MINIMAS, Math.ceil((texto.length - posicao) / 40));
            setVisivel(posicao + passo);
        }, INTERVALO_MS);
        return () => clearTimeout(timer);
    }, [isDigitando, posicao, texto]);

    return {
        textoVisivel: texto.slice(0, posicao),
        isDigitando,
        mostrarTudo: () => setVisivel(texto.length),
        // Para um texto que já existia, como a última resposta de uma conversa retomada.
        mostrarSemDigitar: () => setVisivel(Infinity),
    };
};
