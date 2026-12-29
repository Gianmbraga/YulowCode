import { useMemo } from 'react';
import Markdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import BlocoCodigo from '../BlocoCodigo';

// Link abre em outra aba para não perder a conversa.
const Link = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

// Só colore quando o bloco diz a linguagem: adivinhar erra muito em saída de terminal e texto solto.
const PLUGINS = [[rehypeHighlight, { detect: false }]];

/**
 * Texto do Claude. Sem imagens: carregar uma avisaria o site de onde ela vem.
 * isComInternet vai para os blocos de código: sem saber, a pré-visualização trata como se tivesse consultado.
 */
const TextoMarkdown = ({ children, isComInternet = true }) => {
    const componentes = useMemo(() => ({
        a: Link,
        pre: (props) => <BlocoCodigo {...props} isComInternet={isComInternet} />,
    }), [isComInternet]);

    return <Markdown components={componentes} rehypePlugins={PLUGINS} disallowedElements={['img']}>{children}</Markdown>;
};

export default TextoMarkdown;
