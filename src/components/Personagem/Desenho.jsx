import { CabeloDeCostas, CabeloSolto, Franja, MechasLaterais, Nuca, SOMBRA_FRANJA, Topo } from './cabelo';
import { Bolinha } from './chibi';
import { getExpressao } from './expressoes';
import { BracosNoAr, CorpoNoAr } from './pernas';
import { Quepe } from './quepe';
import { BracoAcenando, BracosApoiados, CostasDaBlusa, Tronco } from './roupa';
import { getTraco } from '../../utils/traco';

const ROSTO = 'M222 196 C214 236 217 262 225 284 C233 308 256 334 284 350 C291 354 297 354 303 350 C336 332 362 308 373 278 C382 252 382 222 378 194Z';
const LINHA_PELE = '#9a5f63';

// Linhas que engrossam no meio, como um traço de caneta.
const QUEIXO = getTraco([[226, 282], [250, 324], [286, 351], [300, 352], [340, 326], [372, 282]], 3, 'linha');
const NARIZ = getTraco([[290, 284], [283, 302], [290, 305]], 2.4, 'linha');

const Cores = () => (
    <defs>
        <linearGradient id="pele" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stopColor="#f3d6ce" /><stop offset="0.5" stopColor="#fbe9e1" /><stop offset="1" stopColor="#f2d2c9" /></linearGradient>
        <linearGradient id="tecido" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#453a50" /><stop offset="0.5" stopColor="#2c2434" /><stop offset="1" stopColor="#1d1724" /></linearGradient>
        <linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f5064" /><stop offset="0.55" stopColor="#5b93a6" /><stop offset="1" stopColor="#a5d6d8" /></linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#837a90" /><stop offset="0.5" stopColor="#efeaf3" /><stop offset="1" stopColor="#9b91a8" /></linearGradient>
        <radialGradient id="rubor"><stop offset="0" stopColor="#e58f90" stopOpacity="0.6" /><stop offset="1" stopColor="#e58f90" stopOpacity="0" /></radialGradient>
        <pattern id="rede" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 H13 M0 0 V13" stroke="#2a2230" strokeWidth="2.8" /></pattern>
        <clipPath id="rosto"><path d={ROSTO} /></clipPath>
        {/* A borda da caixa onde ela se apoia fica em y = 560. */}
        <clipPath id="borda"><rect x="-300" y="-300" width="1200" height="860" /></clipPath>
    </defs>
);

const Fone = ({ x }) => (
    <g stroke="#17111d" strokeWidth="1.4">
        <ellipse cx={x} cy="252" rx="15" ry="36" fill="#2a2230" />
        <ellipse cx={x < 300 ? x - 9 : x + 9} cy="252" rx="10" ry="30" fill="url(#metal)" />
    </g>
);

// Os risquinhos inclinados nas bochechas são o jeito de anime de mostrar vergonha.
const BOCHECHAS = [{ cx: 240, rx: 24 }, { cx: 344, rx: 26 }];

const Corada = () => (
    <g className="personagem__corada">
        {BOCHECHAS.map(({ cx, rx }) => (
            <g key={cx}>
                <ellipse cx={cx} cy="299" rx={rx} ry="12" fill="#e58f90" opacity="0.45" />
                <path d={`M${cx - 11} 305 l5 -10 M${cx - 2} 305 l5 -10 M${cx + 7} 305 l5 -10`} stroke="#c9606c" strokeWidth="1.8" />
            </g>
        ))}
    </g>
);

const Rosto = ({ humor }) => {
    const { olhos, boca, isCorada } = getExpressao(humor);

    return (
        <g>
            <path fill="url(#pele)" d={ROSTO} />
            <g clipPath="url(#rosto)">
                <path fill="#d69c9c" opacity="0.4" d={SOMBRA_FRANJA} transform="translate(5 11)" />
                <path fill="#dca7a4" opacity="0.5" d="M378 230 C372 284 346 318 302 342 C338 336 372 310 388 270Z" />
            </g>
            <path fill={LINHA_PELE} d={QUEIXO} />
            <g className="personagem__rosto">
                {BOCHECHAS.map(({ cx, rx }) => <ellipse key={cx} cx={cx} cy="299" rx={rx} ry="13" fill="url(#rubor)" />)}
                {isCorada && <Corada />}
                <path fill={LINHA_PELE} d={NARIZ} />
                {boca}
                {olhos}
                {humor === 'dormindo' && <circle className="personagem__bolha" cx="306" cy="308" r="15" fill="#dfeef2" fillOpacity="0.75" stroke="#7d94a0" strokeWidth="1.4" />}
            </g>
        </g>
    );
};

const getBracos = ({ humor, isNoAr }) => {
    if (isNoAr) return <BracosNoAr />;
    // Esperando o quepe, ela levanta o braço como no aceno, só que parado.
    return humor === 'acenando' || humor === 'quepe' ? <BracoAcenando /> : <BracosApoiados />;
};

const Desenho = ({ humor, isNoAr }) => {
    const { extra } = getExpressao(humor);

    return (
        <svg viewBox="-30 40 660 520" aria-hidden="true">
            <Cores />
            <g strokeLinejoin="round" strokeLinecap="round">
                {isNoAr && <g className="personagem__fora-da-bola"><CorpoNoAr /></g>}
                <g clipPath="url(#borda)" className="personagem__fora-da-bola">
                    <g className="personagem__corpo">
                        <g className="personagem__cabeca"><CabeloSolto lado="esquerda" /><CabeloSolto lado="direita" /><Nuca /></g>
                        <Tronco />
                        {isNoAr && <g className="personagem__costas"><CostasDaBlusa /></g>}
                        <g className="personagem__cabeca">
                            <Rosto humor={humor} />
                            <MechasLaterais />
                            <Fone x={202} /><Fone x={400} />
                            <Topo />
                            <Franja />
                            {isNoAr && <g className="personagem__costas"><CabeloDeCostas /></g>}
                            <g className="personagem__quepe"><Quepe /></g>
                        </g>
                    </g>
                </g>
                <g className="personagem__fora-da-bola">{getBracos({ humor, isNoAr })}</g>
                {isNoAr && <Bolinha />}
            </g>
            {extra}
        </svg>
    );
};

export default Desenho;
