import { useEffect, useRef, useState } from 'react';
import JanelaPrevia from '../JanelaPrevia';
import { PREVIAS } from '../../utils/previa';
import './style.css';

const TEMPO_AVISO_MS = 1_800;
const ROTULOS = { pronto: 'Copiar', copiado: 'Copiado', erro: 'Não deu' };

// O Markdown marca o bloco com "language-js"; o realce acrescenta "hljs", que não interessa aqui.
const getLinguagem = (node) => {
    const classes = node?.children?.[0]?.properties?.className ?? [];
    const classe = classes.map(String).find((nome) => nome.startsWith('language-'));
    return classe ? classe.slice('language-'.length) : '';
};

const getCodigo = (pre) => pre.textContent.replace(/\n$/, '');

/**
 * Bloco de código das respostas: mostra a linguagem e copia o texto puro, sem as cores.
 * HTML, SVG e Mermaid ganham o Visualizar. isComInternet diz se a resposta consultou a internet.
 */
const BlocoCodigo = ({ node, children, isComInternet = true }) => {
    const preRef = useRef(null);
    const [estado, setEstado] = useState('pronto');
    // O código do momento do clique: a resposta ainda pode estar chegando.
    const [codigoNaPrevia, setCodigoNaPrevia] = useState(null);
    const linguagem = getLinguagem(node).toLowerCase();

    useEffect(() => {
        if (estado === 'pronto') return undefined;
        const timer = setTimeout(() => setEstado('pronto'), TEMPO_AVISO_MS);
        return () => clearTimeout(timer);
    }, [estado]);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(getCodigo(preRef.current));
            setEstado('copiado');
        } catch {
            setEstado('erro');
        }
    };

    return (
        <div className="bloco-codigo">
            <div className="bloco-codigo__topo">
                <span>{linguagem}</span>
                <span className="bloco-codigo__botoes">
                    {PREVIAS[linguagem] && <button type="button" onClick={() => setCodigoNaPrevia(getCodigo(preRef.current))}>Visualizar</button>}
                    <button type="button" onClick={copiar} className={`bloco-codigo__copiar--${estado}`} aria-live="polite">{ROTULOS[estado]}</button>
                </span>
            </div>
            <pre ref={preRef}>{children}</pre>
            {codigoNaPrevia !== null && (
                <JanelaPrevia codigo={codigoNaPrevia} linguagem={linguagem} isComInternet={isComInternet} onFechar={() => setCodigoNaPrevia(null)} />
            )}
        </div>
    );
};

export default BlocoCodigo;
