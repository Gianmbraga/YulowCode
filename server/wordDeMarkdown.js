import {
    AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, LevelFormat, Packer, Paragraph,
    ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import { Lexer } from 'marked';

const FONTE_CODIGO = 'Consolas';
const CINZA_CODIGO = 'F2F2F2';
const NIVEIS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
const ALINHAMENTOS = { center: AlignmentType.CENTER, right: AlignmentType.RIGHT, left: AlignmentType.LEFT };
// Só links de verdade viram link no documento; o resto fica como texto.
const LINK_VALIDO = /^(https?:|mailto:)/i;

// Cada lista numerada recomeça do 1: o Word separa as listas pela "instância" da numeração.
const criarContador = () => {
    let instancia = 0;
    return () => { instancia += 1; return instancia; };
};

const ESTILOS_INLINE = {
    strong: { bold: true },
    em: { italics: true },
    del: { strike: true },
    codespan: { font: FONTE_CODIGO, shading: { type: ShadingType.CLEAR, fill: CINZA_CODIGO } },
};

const textoPuro = (token) => token.text ?? token.raw ?? '';

/** Texto com negrito, itálico, código e links: vira uma lista de TextRun e ExternalHyperlink. */
const converterInline = (tokens = [], estilo = {}) => tokens.flatMap((token) => {
    if (ESTILOS_INLINE[token.type]) {
        const novo = { ...estilo, ...ESTILOS_INLINE[token.type] };
        return token.tokens ? converterInline(token.tokens, novo) : [new TextRun({ text: token.text, ...novo })];
    }
    if (token.type === 'link') {
        const filhos = converterInline(token.tokens, { ...estilo, style: 'Hyperlink' });
        return LINK_VALIDO.test(token.href) ? [new ExternalHyperlink({ link: token.href, children: filhos })] : filhos;
    }
    if (token.type === 'br') return [new TextRun({ text: '', break: 1 })];
    if (token.type === 'image') return [new TextRun({ text: `[imagem: ${token.text}]`, ...estilo, italics: true })];
    if (token.tokens) return converterInline(token.tokens, estilo);
    return [new TextRun({ text: textoPuro(token), ...estilo })];
});

const paragrafo = (tokens, opcoes = {}) => new Paragraph({ children: converterInline(tokens), ...opcoes });

const converterCodigo = ({ text }) => text.split('\n').map((linha) => new Paragraph({
    children: [new TextRun({ text: linha || ' ', font: FONTE_CODIGO, size: 19 })],
    shading: { type: ShadingType.CLEAR, fill: CINZA_CODIGO },
    spacing: { before: 0, after: 0 },
}));

const converterTabela = ({ header, rows, align }) => {
    const celula = (conteudo, indice, isCabecalho) => new TableCell({
        children: [paragrafo(conteudo.tokens, { alignment: ALINHAMENTOS[align[indice]] })],
        shading: isCabecalho ? { type: ShadingType.CLEAR, fill: 'D9E2F3' } : undefined,
    });
    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({ tableHeader: true, children: header.map((item, indice) => celula(item, indice, true)) }),
            ...rows.map((linha) => new TableRow({ children: linha.map((item, indice) => celula(item, indice, false)) })),
        ],
    });
};

const criarConversor = () => {
    const proximaLista = criarContador();

    const converterLista = ({ ordered, items }, nivel) => {
        const instancia = proximaLista();
        return items.flatMap((item) => item.tokens.flatMap((token, indice) => {
            if (token.type === 'list') return converterLista(token, Math.min(nivel + 1, 2));
            const marcador = ordered
                ? { numbering: { reference: 'numerada', level: nivel, instance: instancia } }
                : { bullet: { level: nivel } };
            const tarefa = item.task && indice === 0 ? [new TextRun({ text: item.checked ? '☑ ' : '☐ ' })] : [];
            const filhos = [...tarefa, ...converterInline(token.tokens ?? [{ type: 'text', text: textoPuro(token) }])];
            return [new Paragraph({ children: filhos, ...(indice === 0 ? marcador : { indent: { left: 720 * (nivel + 1) } }) })];
        }));
    };

    const BLOCOS = {
        heading: (token) => [paragrafo(token.tokens, { heading: NIVEIS[token.depth - 1] })],
        paragraph: (token) => [paragrafo(token.tokens)],
        text: (token) => [paragrafo(token.tokens ?? [token])],
        list: (token) => converterLista(token, 0),
        code: converterCodigo,
        table: (token) => [converterTabela(token), new Paragraph({ children: [] })],
        blockquote: (token) => token.tokens.flatMap((filho) => (filho.type === 'paragraph'
            ? [paragrafo(filho.tokens, { indent: { left: 567 }, border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'AAAABB', space: 8 } } })]
            : converterBloco(filho))),
        hr: () => [new Paragraph({ children: [], border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'AAAAAA', space: 1 } } })],
        html: (token) => [new Paragraph({ children: [new TextRun({ text: token.text.trim() })] })],
        space: () => [],
    };

    const converterBloco = (token) => (BLOCOS[token.type] ?? BLOCOS.html)(token);
    return converterBloco;
};

const NUMERACAO = {
    config: [{
        reference: 'numerada',
        levels: [0, 1, 2].map((nivel) => ({
            level: nivel,
            format: LevelFormat.DECIMAL,
            text: `%${nivel + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (nivel + 1), hanging: 360 } } },
        })),
    }],
};

/** Monta um .docx a partir de Markdown: títulos, listas, tabelas, código, citações, negrito e links. */
export const gerarWord = async ({ markdown, titulo }) => {
    const converter = criarConversor();
    const filhos = new Lexer({ gfm: true }).lex(markdown).flatMap(converter);
    const documento = new Document({
        title: titulo,
        creator: 'Yulow',
        styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
        numbering: NUMERACAO,
        sections: [{ children: filhos.length ? filhos : [new Paragraph({ children: [] })] }],
    });
    return Packer.toBuffer(documento);
};
