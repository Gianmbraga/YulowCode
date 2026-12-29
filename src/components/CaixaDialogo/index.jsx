import { useEffect, useRef } from 'react';
import TextoMarkdown from '../TextoMarkdown';
import './style.css';

/**
 * A fala da Yulow. Com onEditar e onGerarDeNovo, a pergunta ganha os botões de editar e de pedir outra resposta.
 * isComInternet diz se a resposta consultou a internet, para a pré-visualização dos blocos de código.
 */
const CaixaDialogo = ({ pergunta, fala, erro, atividade, isPensando, isFalando, isComInternet, onPular, onEditar, onGerarDeNovo }) => {
    const textoRef = useRef(null);

    useEffect(() => {
        if (isFalando) textoRef.current.scrollTop = textoRef.current.scrollHeight;
    }, [fala, isFalando]);

    return (
        <article className="dialogo">
            <h2 className="dialogo__nome">Yulow</h2>
            <div className="dialogo__topo">
                <p className="dialogo__pergunta" title={pergunta}>{pergunta}</p>
                {onEditar && <button type="button" className="dialogo__botao" onClick={onEditar} title="Editar esta pergunta">Editar</button>}
                {onGerarDeNovo && <button type="button" className="dialogo__botao" onClick={onGerarDeNovo} title="Pedir outra resposta para a mesma pergunta">Gerar de novo</button>}
            </div>
            <div className={`dialogo__texto ${isFalando ? 'dialogo__texto--falando' : ''}`} ref={textoRef} tabIndex={0}>
                <TextoMarkdown isComInternet={isComInternet}>{fala}</TextoMarkdown>
                {(atividade || (isPensando && !fala)) && <p className="dialogo__pensando" role="status">{atividade ?? 'Pensando'}<i>.</i><i>.</i><i>.</i></p>}
                {erro && <p className="dialogo__erro" role="alert">{erro}</p>}
            </div>
            {isFalando && <button type="button" className="dialogo__pular" onClick={onPular}>Mostrar tudo</button>}
        </article>
    );
};

export default CaixaDialogo;
