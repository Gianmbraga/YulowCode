import { useEffect, useRef } from 'react';
import TextoMarkdown from '../TextoMarkdown';
import './style.css';

const CaixaDialogo = ({ pergunta, fala, erro, atividade, isPensando, isFalando, onPular }) => {
    const textoRef = useRef(null);

    useEffect(() => {
        if (isFalando) textoRef.current.scrollTop = textoRef.current.scrollHeight;
    }, [fala, isFalando]);

    return (
        <article className="dialogo">
            <h2 className="dialogo__nome">Yulow</h2>
            <p className="dialogo__pergunta" title={pergunta}>{pergunta}</p>
            <div className={`dialogo__texto ${isFalando ? 'dialogo__texto--falando' : ''}`} ref={textoRef} tabIndex={0}>
                <TextoMarkdown>{fala}</TextoMarkdown>
                {(atividade || (isPensando && !fala)) && <p className="dialogo__pensando" role="status">{atividade ?? 'Pensando'}<i>.</i><i>.</i><i>.</i></p>}
                {erro && <p className="dialogo__erro" role="alert">{erro}</p>}
            </div>
            {isFalando && <button type="button" className="dialogo__pular" onClick={onPular}>Mostrar tudo</button>}
        </article>
    );
};

export default CaixaDialogo;
