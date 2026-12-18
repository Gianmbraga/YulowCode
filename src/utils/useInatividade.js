import { useEffect, useRef, useState } from 'react';

const TEMPO_SONOLENTA_MS = 60_000;
const TEMPO_DORMINDO_MS = 120_000;
const TEMPO_ACORDANDO_MS = 3_000;
const EVENTOS_DE_PRESENCA = ['pointermove', 'pointerdown', 'wheel'];

/**
 * Acompanha a ausência da pessoa: 'ativa' → 'sonolenta' → 'dormindo' → 'acordando' → 'ativa'.
 * Mexer o mouse afasta o sono, mas não acorda quem já dormiu: para isso é preciso
 * clicar no alvo ou começar a digitar, como se ela sentisse que o trabalho voltou.
 */
export const useInatividade = ({ isPausada, alvoRef }) => {
    const [fase, setFase] = useState('ativa');
    const faseRef = useRef(fase);

    useEffect(() => {
        faseRef.current = fase;
    }, [fase]);

    useEffect(() => {
        if (isPausada) {
            setFase('ativa');
            return undefined;
        }

        let timers = [];
        let ultimaPosicao = null;

        const reiniciar = () => {
            timers.forEach(clearTimeout);
            timers = [
                setTimeout(() => setFase('sonolenta'), TEMPO_SONOLENTA_MS),
                setTimeout(() => setFase('dormindo'), TEMPO_DORMINDO_MS),
            ];
        };

        const voltar = () => {
            setFase((atual) => (atual === 'dormindo' || atual === 'acordando' ? 'acordando' : 'ativa'));
            reiniciar();
        };

        // O navegador dispara pointermove com o mouse parado quando algo se mexe embaixo dele.
        const isMouseParado = (event) => {
            if (event.type !== 'pointermove') return false;
            const posicao = `${event.screenX},${event.screenY}`;
            const isParado = ultimaPosicao === null || ultimaPosicao === posicao;
            ultimaPosicao = posicao;
            return isParado;
        };

        const isNoAlvo = (event) => event.type === 'pointerdown' && Boolean(alvoRef.current?.contains(event.target));

        const onPresenca = (event) => {
            if (isMouseParado(event)) return;
            if (faseRef.current === 'dormindo' && !isNoAlvo(event)) return;
            voltar();
        };

        const onVisibilidade = () => {
            if (document.visibilityState === 'visible' && faseRef.current !== 'dormindo') voltar();
        };

        reiniciar();
        EVENTOS_DE_PRESENCA.forEach((evento) => window.addEventListener(evento, onPresenca, { passive: true }));
        window.addEventListener('keydown', voltar);
        document.addEventListener('visibilitychange', onVisibilidade);
        return () => {
            timers.forEach(clearTimeout);
            EVENTOS_DE_PRESENCA.forEach((evento) => window.removeEventListener(evento, onPresenca));
            window.removeEventListener('keydown', voltar);
            document.removeEventListener('visibilitychange', onVisibilidade);
        };
    }, [isPausada, alvoRef]);

    useEffect(() => {
        if (fase !== 'acordando') return undefined;
        const timer = setTimeout(() => setFase('ativa'), TEMPO_ACORDANDO_MS);
        return () => clearTimeout(timer);
    }, [fase]);

    return fase;
};
