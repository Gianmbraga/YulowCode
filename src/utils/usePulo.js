import { useLayoutEffect, useRef, useState } from 'react';

// Vão para o CSS da personagem como --duracao-pulo e --duracao-quepe.
const DURACAO_PULO_MS = 2000;
const DURACAO_QUEPE_MS = 1400;
const ALTURA_DO_PULO = 70;
const INCLINACAO = 7;
// Ao pousar, ela afunda até o pescoço: da altura dela, o que fica abaixo do queixo.
const FUNDO_DO_POUSO = 0.42;
// Ainda afundada, só com a cabeça para fora, ela sai da pose do pulo e passa a esperar o quepe.
const MOMENTO_DO_QUEPE = 0.8;
// Recorte que não esconde nada, e o que esconde só o que passa da borda de baixo.
const SEM_RECORTE = 'inset(-200vh -200vw -200vh -200vw)';
const RECORTE_NA_BORDA = 'inset(-200vh -200vw 0px -200vw)';

// Medido pela base, porque é dali que ela pula e é ali que cai.
const getBase = (elemento) => {
    const { left, bottom, width, height } = elemento.getBoundingClientRect();
    return { x: left + width / 2, y: bottom, width, height };
};

const isMovimentoReduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Agacha, pula inclinada para o lado em que vai, cai atrás da borda só com a cabeça para fora e sobe.
const criarQuadros = ({ dx, dy, escala, fundo }) => [
    { transform: `translate(${dx}px, ${dy}px) scale(${escala})` },
    { transform: `translate(${dx}px, ${dy}px) scale(${escala * 1.05}, ${escala * 0.9})`, offset: 0.1, easing: 'ease-out' },
    { transform: `translate(${dx * 0.4}px, ${Math.min(dy, 0) - ALTURA_DO_PULO}px) rotate(${-Math.sign(dx) * INCLINACAO}deg) scale(${(escala + 1) / 2})`, offset: 0.38, easing: 'ease-in' },
    { transform: 'translate(0, 0)', offset: 0.56, easing: 'ease-in' },
    { transform: `translate(0, ${fundo}px)`, offset: 0.64 },
    { transform: `translate(0, ${fundo}px)`, offset: 0.8, easing: 'ease-out' },
    { transform: 'translate(0, -10px)', offset: 0.92, easing: 'ease-in-out' },
    { transform: 'none' },
];

// A borda só corta depois que ela passou do alto do pulo; antes, ela pode vir de qualquer lugar da tela.
const QUADROS_DO_RECORTE = [
    { clipPath: SEM_RECORTE },
    { clipPath: SEM_RECORTE, offset: 0.5 },
    { clipPath: RECORTE_NA_BORDA, offset: 0.52 },
    { clipPath: RECORTE_NA_BORDA },
];

/**
 * Quando a chave muda e o layout leva o elemento para outro lugar, ele pula do lugar antigo
 * e cai no novo atrás da borda de baixo de recorteRef, com o quepe voando e chegando depois.
 * Devolve a fase, para o desenho trocar de pose: 'pulando', 'quepe' ou null.
 */
export const usePulo = ({ ref, recorteRef, chave }) => {
    const anteriorRef = useRef({ chave, base: null });
    const animacoesRef = useRef([]);
    const [fase, setFase] = useState(null);

    // A posição antiga só existe antes de o React mudar a tela, ou seja, durante a renderização.
    if (anteriorRef.current.chave !== chave) {
        anteriorRef.current = { chave, base: ref.current && getBase(ref.current) };
    }

    useLayoutEffect(() => {
        const { base: antes } = anteriorRef.current;
        anteriorRef.current.base = null;
        // Sem pulo, garante a pose normal: um pulo interrompido não pode deixá-la presa no ar.
        if (!antes || !ref.current || !recorteRef.current || isMovimentoReduzido()) return setFase(null);

        const depois = getBase(ref.current);
        const movimento = { dx: antes.x - depois.x, dy: antes.y - depois.y, escala: antes.width / depois.width, fundo: depois.height * FUNDO_DO_POUSO };
        ref.current.style.transformOrigin = '50% 100%';
        // A cambalhota (no CSS da personagem) gira para o lado em que ela vai.
        ref.current.style.setProperty('--sentido-pulo', movimento.dx > 0 ? -1 : 1);
        ref.current.style.setProperty('--duracao-pulo', `${DURACAO_PULO_MS}ms`);
        ref.current.style.setProperty('--duracao-quepe', `${DURACAO_QUEPE_MS}ms`);
        animacoesRef.current.forEach((animacao) => animacao.cancel());
        animacoesRef.current = [
            ref.current.animate(criarQuadros(movimento), { duration: DURACAO_PULO_MS }),
            recorteRef.current.animate(QUADROS_DO_RECORTE, { duration: DURACAO_PULO_MS }),
        ];

        setFase('pulando');
        const inicioDoQuepe = DURACAO_PULO_MS * MOMENTO_DO_QUEPE;
        const timers = [
            setTimeout(() => setFase('quepe'), inicioDoQuepe),
            setTimeout(() => setFase(null), inicioDoQuepe + DURACAO_QUEPE_MS),
        ];
        return () => timers.forEach(clearTimeout);
    }, [chave, ref, recorteRef]);

    return fase;
};
