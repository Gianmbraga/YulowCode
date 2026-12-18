import { useEffect, useMemo, useRef, useState } from 'react';
import { useInatividade } from '../../utils/useInatividade';

// Fria por fora, mas sem largar a pessoa: o lado amigável aparece pouco, e por isso vale mais.
const SAUDACOES = ['...Ah. É você.', 'Hm. Oi.', 'Chegou. Vamos lá.'];
const GESTOS = [{ humor: 'entediada' }, { humor: 'curiosa' }, { humor: 'entediada', fala: '...' }, { humor: 'cantarolando' }];
const CUTUCADAS = [
    { humor: 'emburrada', fala: '...Precisa disso?' },
    { humor: 'emburrada', fala: 'Cutucar não deixa nada mais rápido, viu.' },
    { humor: 'surpresa', fala: 'Para. ...Tá, essa foi engraçada.' },
    { humor: 'emburrada', fala: 'De novo? Tá bom, tá bom.' },
    { humor: 'entediada', fala: 'Hm.' },
];
const SORRISO_RARO = { humor: 'feliz', fala: 'Heh.' };
const CHANCE_SORRISO_RARO = 0.1;
const FALAS_DA_FASE = {
    sonolenta: ['Vai demorar?...', 'Hmm... ainda tô aqui.'],
    acordando: [
        'Eu não tava dormindo. Tava pensando.',
        'Hm? Ah. Voltou. Não que eu tivesse esperando.',
        'Demorou, hein. ...Não que eu ligue.',
        'Cinco minutinhos... tá, tá. Acordei.',
    ],
};

const DURACAO_REACAO_MS = 2_800;
const ESPERA_MINIMA_MS = 7_000;
const ESPERA_VARIAVEL_MS = 7_000;

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

const sortearCutucada = () => (Math.random() < CHANCE_SORRISO_RARO ? SORRISO_RARO : sortear(CUTUCADAS));

/** Junta o que acontece no chat com a vida própria da personagem. */
export const useHumor = ({ humorDoChat, alvoRef }) => {
    const isOcupada = humorDoChat === 'pensando' || humorDoChat === 'falando';
    const fase = useInatividade({ isPausada: isOcupada, alvoRef });
    const [reacao, setReacao] = useState(() => ({ humor: 'acenando', fala: sortear(SAUDACOES) }));
    const humorAnteriorRef = useRef(humorDoChat);
    // Sorteada uma vez por fase, para a fala não trocar a cada renderização.
    const falaDaFase = useMemo(() => FALAS_DA_FASE[fase] && sortear(FALAS_DA_FASE[fase]), [fase]);

    const getAtual = () => {
        if (isOcupada) return { humor: humorDoChat };
        if (fase !== 'ativa') return { humor: fase, fala: falaDaFase };
        return reacao ?? { humor: humorDoChat };
    };
    const { humor, fala } = getAtual();

    useEffect(() => {
        if (!reacao) return undefined;
        const timer = setTimeout(() => setReacao(null), DURACAO_REACAO_MS);
        return () => clearTimeout(timer);
    }, [reacao]);

    // No fim de uma resposta, só um sorrisinho de canto. Quando a pessoa digita, para o que estava fazendo.
    useEffect(() => {
        const isRespostaPronta = humorAnteriorRef.current === 'falando' && humorDoChat === 'esperando';
        humorAnteriorRef.current = humorDoChat;
        if (isRespostaPronta) setReacao({ humor: 'atenta' });
        if (humorDoChat === 'atenta') setReacao(null);
    }, [humorDoChat]);

    useEffect(() => {
        if (humor !== 'esperando') return undefined;
        const espera = ESPERA_MINIMA_MS + Math.random() * ESPERA_VARIAVEL_MS;
        const timer = setTimeout(() => setReacao(sortear(GESTOS)), espera);
        return () => clearTimeout(timer);
    }, [humor]);

    const cutucar = () => {
        if (!isOcupada && fase === 'ativa') setReacao({ ...sortearCutucada() });
    };

    return { humor, fala, cutucar };
};
