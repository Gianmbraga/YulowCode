import { useState } from 'react';
import { instrucoesAPI } from '../../services/InstrucoesAPI';

/**
 * A janela "Sobre você": as instruções que valem em todas as conversas. Lê do servidor a cada abertura.
 * Se a leitura falhar, texto fica null e a janela mostra só o erro, para um Salvar não apagar o que existe.
 */
export const useInstrucoes = () => {
    const [isAberta, setIsAberta] = useState(false);
    const [texto, setTexto] = useState(null);
    const [erro, setErro] = useState(null);
    const [isSalvando, setIsSalvando] = useState(false);

    const abrir = async () => {
        setErro(null);
        setTexto(null);
        const response = await instrucoesAPI.getInstrucoes();
        if (response.success) setTexto(response.data.texto);
        else setErro(response.message);
        setIsAberta(true);
    };

    const fechar = () => setIsAberta(false);

    const salvar = async (novo) => {
        setIsSalvando(true);
        setErro(null);
        const response = await instrucoesAPI.putInstrucoes(novo);
        setIsSalvando(false);
        if (!response.success) return setErro(response.message);
        fechar();
    };

    return { texto, isAberta, erro, isSalvando, abrir, fechar, salvar };
};
