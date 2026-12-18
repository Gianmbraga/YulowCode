import { useEffect, useRef } from 'react';
import './style.css';

/** Janela por cima da tela, com título e botão de fechar. Abre assim que aparece. */
const Janela = ({ titulo, className = '', onFechar, children }) => {
    const dialogRef = useRef(null);

    useEffect(() => { dialogRef.current.showModal(); }, []);

    return (
        <dialog className={`janela ${className}`} ref={dialogRef} onClose={onFechar} aria-label={titulo}>
            <header>
                <h2>{titulo}</h2>
                <button type="button" onClick={() => dialogRef.current.close()}>Fechar</button>
            </header>
            {children}
        </dialog>
    );
};

export default Janela;
