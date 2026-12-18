import Markdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import BlocoCodigo from '../BlocoCodigo';

// Link abre em outra aba para não perder a conversa.
const Link = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

const COMPONENTES = { a: Link, pre: BlocoCodigo };
// Só colore quando o bloco diz a linguagem: adivinhar erra muito em saída de terminal e texto solto.
const PLUGINS = [[rehypeHighlight, { detect: false }]];

/** Texto do Claude. Sem imagens: carregar uma avisaria o site de onde ela vem. */
const TextoMarkdown = ({ children }) => (
    <Markdown components={COMPONENTES} rehypePlugins={PLUGINS} disallowedElements={['img']}>{children}</Markdown>
);

export default TextoMarkdown;
