import { useEffect, useState } from 'react';
import { projetosAPI } from '../../services/ProjetosAPI';

const TEMPO_CONFIRMACAO_MS = 2_500;

/** A anotação que a Yulow sugeriu. Só vira nota quando a pessoa clica em Anotar. */
export const useAnotacao = () => {
    // estado: 'pendente' | 'salvando' | 'anotada'
    const [sugestao, setSugestao] = useState(null);

    // O "Anotado" fica um instante na tela e some sozinho.
    useEffect(() => {
        if (sugestao?.estado !== 'anotada') return undefined;
        const timer = setTimeout(() => setSugestao(null), TEMPO_CONFIRMACAO_MS);
        return () => clearTimeout(timer);
    }, [sugestao?.estado]);

    const receber = ({ texto, projetoId }) => setSugestao({ texto, projetoId, estado: 'pendente', erro: null });

    const anotar = async () => {
        if (sugestao?.estado !== 'pendente') return;
        setSugestao((atual) => ({ ...atual, estado: 'salvando', erro: null }));
        const response = await projetosAPI.postAnotacao(sugestao.projetoId, sugestao.texto);
        setSugestao((atual) => atual && { ...atual, estado: response.success ? 'anotada' : 'pendente', erro: response.message });
    };

    return { sugestao, receber, anotar, descartar: () => setSugestao(null) };
};
