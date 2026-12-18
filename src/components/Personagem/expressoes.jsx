import { getTraco } from '../../utils/traco';

const TINTA = '#33232e';
const LINHA_BOCA = '#8a4a52';

// O olho da esquerda é mais estreito porque o rosto está levemente virado.
const OLHOS_BASE = [{ lado: 'esq', x: 255, fora: -1, escala: 0.9 }, { lado: 'dir', x: 331, fora: 1, escala: 1 }];

// "abertura" é a altura da pálpebra: perto de 0 quase fecha, perto de 20 arregala.
const getContorno = ({ x, fora, escala, abertura }) => {
    const p = (dx, y) => [x + fora * dx * escala, y];
    const s = (dx, y) => p(dx, y).join(' ');
    const topo = 264 - abertura;

    return {
        olho: `M${s(27, 262)} C${s(17, topo - 3)} ${s(-10, topo - 5)} ${s(-23, 269)} C${s(-18, 281)} ${s(-5, 285)} ${s(7, 283)} C${s(18, 281)} ${s(25, 273)} ${s(27, 262)}Z`,
        linhas: [
            getTraco([p(-25, 271), p(-12, topo + 3), p(6, topo), p(21, 259), p(36, 255)], 7.5, 'linha'),
            getTraco([p(17, 258), p(27, 254), p(35, 246)], 4, 'linha'),
            getTraco([p(22, 262), p(31, 262), p(39, 260)], 3.6, 'linha'),
            getTraco([p(23, 274), p(10, 284), p(-5, 285)], 2.2, 'linha'),
        ],
        dobra: getTraco([p(-16, topo - 3), p(2, topo - 9), p(22, topo - 2)], 1.8, 'linha'),
        sobrancelha: getTraco([p(-20, 240), p(4, 232), p(28, 239)], 4.2, 'linha'),
    };
};

const Olho = ({ abertura, ...base }) => {
    const { lado, x } = base;
    const { olho, linhas, dobra, sobrancelha } = getContorno({ ...base, abertura });

    return (
        <g>
            <clipPath id={`olho-${lado}`}><path d={olho} /></clipPath>
            <path d={olho} fill="#fbf4f3" />
            <g clipPath={`url(#olho-${lado})`}>
                <g className="personagem__iris">
                    <ellipse cx={x} cy="267" rx="13" ry="17" fill="url(#iris)" stroke="#25404f" strokeWidth="1.6" />
                    <path d={`M${x - 7} 277 l3 -7 M${x} 281 v-8 M${x + 7} 277 l-3 -7`} stroke="#d3f0ee" strokeWidth="1.2" opacity="0.7" />
                    <ellipse className="personagem__pupila" cx={x} cy="266" rx="4.6" ry="7" fill="#172732" />
                    <ellipse cx={x - 5} cy="261" rx="3.6" ry="3" fill="#fff" />
                    <circle cx={x + 5} cy="274" r="1.6" fill="#fff" opacity="0.85" />
                </g>
                <path d={linhas[0]} fill="#7d6480" opacity="0.45" transform="translate(0 6)" />
            </g>
            {linhas.map((d) => <path key={d} d={d} fill={TINTA} />)}
            <path d={dobra} fill="#b0797d" />
            <path className="personagem__sobrancelhas" d={sobrancelha} fill="#8f6f47" />
        </g>
    );
};

const Olhos = ({ abertura }) => (
    <g className="personagem__olhos">
        {OLHOS_BASE.map((base) => <Olho key={base.lado} {...base} abertura={abertura} />)}
    </g>
);

const SORRINDO = [
    getTraco([[231, 276], [244, 262], [262, 262], [277, 275]], 5.5, 'linha'),
    getTraco([[307, 275], [322, 261], [343, 262], [358, 277]], 5.5, 'linha'),
    getTraco([[234, 271], [228, 267], [224, 261]], 3, 'linha'),
    getTraco([[354, 271], [361, 267], [366, 260]], 3, 'linha'),
];

// >_< de quem pula sem pensar duas vezes.
const APERTADOS = [
    getTraco([[234, 256], [252, 264], [266, 269], [252, 274], [236, 282]], 6, 'linha'),
    getTraco([[354, 254], [334, 263], [318, 268], [334, 274], [352, 284]], 6, 'linha'),
];

// Na decolagem os olhos apertam; na queda, arregalam. O CSS troca um pelo outro.
const OlhosDoPulo = () => (
    <g>
        <g className="personagem__olhos-decolagem">{APERTADOS.map((d) => <path key={d} d={d} fill={TINTA} />)}</g>
        <g className="personagem__olhos-queda"><Olhos abertura={25} /></g>
    </g>
);

const Venda = () => (
    <g>
        <path fill="#1f1826" d="M217 240 C268 254 330 252 382 234 L380 276 C330 298 264 300 222 282 C217 268 216 254 217 240Z" />
        <path fill="none" stroke="#1f1826" strokeWidth="7" strokeDasharray="0.1 7" d="M224 284 C266 301 330 299 379 278" />
        <path fill="#6d5a74" opacity="0.7" d={getTraco([[224, 254], [270, 264], [330, 262], [376, 248]], 5, 'linha')} />
        <path fill="none" stroke="#6d5a74" strokeWidth="1.2" strokeDasharray="4 4" d="M224 273 C266 290 330 288 379 267" />
    </g>
);

const OLHOS = {
    paisagem: <Olhos abertura={14} />,
    abertos: <Olhos abertura={25} />,
    pesados: <Olhos abertura={5} />,
    semicerrados: <Olhos abertura={9} />,
    sorrindo: <g>{SORRINDO.map((d) => <path key={d} d={d} fill={TINTA} />)}</g>,
    vendados: <Venda />,
    pulo: <OlhosDoPulo />,
};

const Linha = ({ pontos, largura = 2.8 }) => <path fill={LINHA_BOCA} d={getTraco(pontos, largura, 'linha')} />;
const ABERTA = { fill: '#8a3d48', stroke: LINHA_BOCA, strokeWidth: 1.3 };

const BOCAS = {
    paisagem: <g><Linha pontos={[[276, 324], [288, 325], [302, 324]]} /><Linha pontos={[[285, 332], [290, 333], [295, 332]]} largura={1.2} /></g>,
    sorrisinho: <g><Linha pontos={[[274, 322], [288, 327], [304, 320]]} /><Linha pontos={[[284, 333], [290, 334], [296, 333]]} largura={1.6} /></g>,
    torta: <Linha pontos={[[277, 326], [290, 323], [302, 327]]} />,
    triste: <Linha pontos={[[275, 328], [288, 322], [302, 328]]} />,
    falando: <path className="personagem__boca-falando" {...ABERTA} d="M275 321 C284 318 294 318 303 321 C301 331 295 335 289 335 C282 335 277 331 275 321Z" />,
    bocejo: <ellipse className="personagem__bocejo" {...ABERTA} cx="289" cy="327" rx="8.5" ry="11" />,
    susto: <ellipse {...ABERTA} cx="289" cy="326" rx="5" ry="6.5" />,
    assobio: <ellipse {...ABERTA} cx="290" cy="325" rx="3.4" ry="3.8" />,
    grito: <path {...ABERTA} d="M272 318 C283 314 296 314 307 318 C306 334 298 343 290 343 C281 343 274 334 272 318Z" />,
};

const Pensamento = () => (
    <g className="personagem__flutua" fill="#fbf5f3" stroke={TINTA} strokeWidth="2">
        <circle cx="446" cy="112" r="6" /><circle cx="466" cy="90" r="10" /><ellipse cx="516" cy="52" rx="50" ry="31" />
        <g fill={TINTA} stroke="none"><circle cx="496" cy="52" r="5" /><circle cx="516" cy="52" r="5" /><circle cx="536" cy="52" r="5" /></g>
    </g>
);

const Sono = () => (
    <g className="personagem__letras">
        <text x="430" y="112" fontSize="38">z</text>
        <text x="462" y="76" fontSize="52">z</text>
        <text x="504" y="34" fontSize="68">z</text>
    </g>
);

const Notas = () => (
    <g className="personagem__letras">
        <text x="446" y="104" fontSize="50">♪</text>
        <text x="498" y="58" fontSize="68">♫</text>
    </g>
);

const RISCOS_SUSTO = [[[446, 92], [462, 80], [478, 66]], [[460, 122], [480, 120], [502, 112]], [[424, 66], [432, 48], [436, 30]]];

const Susto = () => <g className="personagem__susto" fill="#e0556a">{RISCOS_SUSTO.map((pontos) => <path key={pontos[0]} d={getTraco(pontos, 9, 'linha')} />)}</g>;

const EXTRAS = { pensamento: <Pensamento />, sono: <Sono />, notas: <Notas />, susto: <Susto /> };

/** Cada humor combina olhos, boca e um efeito. O movimento de cada um está em style.css. */
const EXPRESSOES = {
    esperando: { olhos: 'paisagem', boca: 'paisagem' },
    atenta: { olhos: 'paisagem', boca: 'sorrisinho' },
    pensando: { olhos: 'paisagem', boca: 'torta', extra: 'pensamento' },
    falando: { olhos: 'paisagem', boca: 'falando' },
    preocupada: { olhos: 'paisagem', boca: 'triste' },
    curiosa: { olhos: 'paisagem', boca: 'paisagem' },
    cantarolando: { olhos: 'sorrindo', boca: 'assobio', extra: 'notas' },
    feliz: { olhos: 'sorrindo', boca: 'sorrisinho' },
    acenando: { olhos: 'paisagem', boca: 'sorrisinho' },
    surpresa: { olhos: 'abertos', boca: 'susto', extra: 'susto' },
    sonolenta: { olhos: 'pesados', boca: 'bocejo' },
    dormindo: { olhos: 'vendados', boca: 'paisagem', extra: 'sono' },
    // Acorda de cara fechada e corada, como quem foi pega no flagra.
    acordando: { olhos: 'semicerrados', boca: 'torta', isCorada: true },
    emburrada: { olhos: 'semicerrados', boca: 'torta', isCorada: true },
    entediada: { olhos: 'semicerrados', boca: 'paisagem' },
    pulando: { olhos: 'pulo', boca: 'grito' },
    quepe: { olhos: 'paisagem', boca: 'assobio' },
};

export const getExpressao = (humor) => {
    const { olhos, boca, extra, isCorada = false } = EXPRESSOES[humor];
    return { olhos: OLHOS[olhos], boca: BOCAS[boca], extra: EXTRAS[extra], isCorada };
};
