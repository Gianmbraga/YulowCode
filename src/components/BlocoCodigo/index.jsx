import { useEffect, useRef, useState } from 'react';
import './style.css';

const TEMPO_AVISO_MS = 1_800;
const ROTULOS = { pronto: 'Copiar', copiado: 'Copiado', erro: 'Não deu' };

// O Markdown marca o bloco com "language-js"; o realce acrescenta "hljs", que não interessa aqui.
const getLinguagem = (node) => {
    const classes = node?.children?.[0]?.properties?.className ?? [];
    const classe = classes.map(String).find((nome) => nome.startsWith('language-'));
    return classe ? classe.slice('language-'.length) : '';
};

/** Bloco de código das respostas: mostra a linguagem e copia o texto puro, sem as cores. */
const BlocoCodigo = ({ node, children }) => {
    const preRef = useRef(null);
    const [estado, setEstado] = useState('pronto');

    useEffect(() => {
        if (estado === 'pronto') return undefined;
        const timer = setTimeout(() => setEstado('pronto'), TEMPO_AVISO_MS);
        return () => clearTimeout(timer);
    }, [estado]);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(preRef.current.textContent.replace(/\n$/, ''));
            setEstado('copiado');
        } catch {
            setEstado('erro');
        }
    };

    return (
        <div className="bloco-codigo">
            <div className="bloco-codigo__topo">
                <span>{getLinguagem(node)}</span>
                <button type="button" onClick={copiar} className={`bloco-codigo__copiar--${estado}`} aria-live="polite">{ROTULOS[estado]}</button>
            </div>
            <pre ref={preRef}>{children}</pre>
        </div>
    );
};

export default BlocoCodigo;
