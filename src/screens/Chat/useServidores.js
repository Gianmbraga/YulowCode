import { useCallback, useEffect, useState } from 'react';
import { servidoresAPI } from '../../services/ServidoresAPI';

const INTERVALO_LISTA_MS = 4000;
const INTERVALO_LOG_MS = 2000;

/** Repete a função enquanto a aba está visível, para não ficar pedindo com a janela minimizada. */
const useRepetir = (funcao, intervaloMs, isLigado) => {
    useEffect(() => {
        if (!isLigado) return undefined;
        const rodar = () => document.visibilityState === 'visible' && funcao();
        rodar();
        const timer = setInterval(rodar, intervaloMs);
        return () => clearInterval(timer);
    }, [funcao, intervaloMs, isLigado]);
};

/**
 * Os servidores de desenvolvimento que a Yulow subiu. A lista é conferida de tempos em tempos, porque um
 * servidor pode cair sozinho. Com a janela aberta, o log do escolhido atualiza a cada 2 segundos.
 */
export const useServidores = () => {
    const [servidores, setServidores] = useState([]);
    const [isAberta, setIsAberta] = useState(false);
    const [escolhidoId, setEscolhidoId] = useState(null);
    const [log, setLog] = useState('');
    const [erro, setErro] = useState(null);

    const atualizarLista = useCallback(async () => {
        const response = await servidoresAPI.getLista();
        if (response.success) setServidores(response.data.servidores);
    }, []);
    useRepetir(atualizarLista, INTERVALO_LISTA_MS, true);

    const escolhido = servidores.find(({ id }) => id === escolhidoId) ?? servidores[0] ?? null;
    const idDoLog = escolhido?.id ?? null;
    const atualizarLog = useCallback(async () => {
        const response = await servidoresAPI.getLog(idDoLog);
        if (response.success) setLog(response.data.texto);
    }, [idDoLog]);
    useRepetir(atualizarLog, INTERVALO_LOG_MS, isAberta && Boolean(idDoLog));

    const parar = async (id) => {
        setErro(null);
        const response = await servidoresAPI.postParar(id);
        if (!response.success) setErro(response.message);
        atualizarLista();
    };

    const abrir = () => {
        setErro(null);
        setIsAberta(true);
    };

    return {
        servidores,
        rodando: servidores.filter(({ estado }) => estado === 'rodando').length,
        escolhido,
        log,
        erro,
        isAberta,
        abrir,
        fechar: () => setIsAberta(false),
        escolher: (id) => {
            setLog('');
            setEscolhidoId(id);
        },
        parar,
    };
};
