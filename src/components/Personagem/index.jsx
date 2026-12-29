import { useEffect, useRef } from 'react';
import Desenho from './Desenho';
import { useHumor } from './useHumor';
import './style.css';

const limitar = (valor) => Math.max(-1, Math.min(1, valor));

/** verificacao é o último build ou teste da resposta, { id, isSucesso }, para ela comemorar ou lamentar. */
const Personagem = ({ humorDoChat, verificacao = null, fasePulo = null }) => {
    const botaoRef = useRef(null);
    const { humor, fala, cutucar } = useHumor({ humorDoChat, verificacao, alvoRef: botaoRef });

    // Vai direto para o CSS: renderizar o React a cada movimento do mouse seria pesado.
    useEffect(() => {
        const olharParaMouse = ({ clientX, clientY }) => {
            const { left, top, width, height } = botaoRef.current.getBoundingClientRect();
            const x = limitar((clientX - left - width / 2) / (window.innerWidth / 2));
            const y = limitar((clientY - top - height * 0.4) / (window.innerHeight / 2));
            botaoRef.current.style.setProperty('--olhar-x', x.toFixed(2));
            botaoRef.current.style.setProperty('--olhar-y', y.toFixed(2));
        };

        window.addEventListener('pointermove', olharParaMouse, { passive: true });
        return () => window.removeEventListener('pointermove', olharParaMouse);
    }, []);

    // No pulo, o rosto e o corpo são do pulo ('pulando' e depois 'quepe'), seja qual for o humor do momento.
    const humorVisivel = fasePulo ?? humor;

    return (
        <button type="button" ref={botaoRef} className={`personagem personagem--${humorVisivel}`} onClick={cutucar} aria-label="Cutucar a Yulow">
            <Desenho humor={humorVisivel} isNoAr={fasePulo === 'pulando'} />
            {fala && <span key={fala} className="personagem__fala">{fala}</span>}
        </button>
    );
};

export default Personagem;
