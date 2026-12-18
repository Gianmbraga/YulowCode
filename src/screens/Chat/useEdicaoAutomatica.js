import { useState } from 'react';

const CHAVE = 'yulowcode:edicaoAutomatica';

/** A chave "Editar sem perguntar". Começa desligada e fica guardada neste navegador. */
export const useEdicaoAutomatica = () => {
    const [isLigada, setIsLigada] = useState(() => localStorage.getItem(CHAVE) === 'sim');

    const alternar = () => {
        const isNova = !isLigada;
        localStorage.setItem(CHAVE, isNova ? 'sim' : 'nao');
        setIsLigada(isNova);
    };

    return { isLigada, alternar };
};
