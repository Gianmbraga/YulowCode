import { useState } from 'react';
import { resumirPergunta } from '../../utils/anexos';
import { hasAcoesDepois } from '../../utils/conversas';

/** A pergunta sendo editada no campo: guarda só o índice dela na lista de mensagens. */
export const useEdicaoPergunta = ({ mensagens, isCarregando, setRascunho, limparAnexos }) => {
    const [indice, setIndice] = useState(null);

    const iniciar = (novoIndice) => {
        if (isCarregando || mensagens[novoIndice]?.autor !== 'voce') return;
        setIndice(novoIndice);
        setRascunho(mensagens[novoIndice].texto);
        limparAnexos();
    };

    const cancelar = () => {
        setIndice(null);
        setRascunho('');
    };

    return {
        indice,
        encerrar: () => setIndice(null),
        iniciar,
        cancelar,
        resumo: indice !== null && mensagens[indice] ? {
            indice,
            pergunta: resumirPergunta(mensagens[indice]),
            hasAnexos: Boolean(mensagens[indice].anexos?.length),
            hasAcoesDepois: hasAcoesDepois(mensagens, indice),
        } : null,
    };
};
