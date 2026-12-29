import { Estrela } from './roupa';

const CONTORNO = '#17111d';
const CABELO = { medio: '#f2dda8', claro: '#ffebba', sombra: '#b98f52' };

// O centro da bolinha: é em volta dele que ela gira e que a fumacinha estoura.
const CX = 300;
const CY = 330;

// A cabeça e o corpo encolhidos viram uma bola só: cabelo em cima, rosto no meio, uniforme embaixo.
const CABELO_DE_CIMA = 'M204 330 C196 262 240 222 300 222 C360 222 404 262 396 330 L384 300 L366 318 L350 288 L330 306 L310 282 L290 306 L270 286 L252 316 L234 292 L216 320Z';
const ANTENINHA = 'M300 224 C290 196 308 178 328 186 C312 192 306 206 300 224Z';
const LINHAS_DE_QUEDA = ['M232 168 V112', 'M268 150 V118', 'M300 140 V70', 'M332 150 V114', 'M368 168 V108'];
const FUMACA = Array.from({ length: 8 }, (_, i) => {
    const angulo = (i / 8) * Math.PI * 2;
    return { cx: CX + Math.cos(angulo) * 120, cy: CY + Math.sin(angulo) * 110, r: 20 + (i % 3) * 6 };
});

// Os olhos ">" e "<" e a boca "w", o rosto de meme.
const Rostinho = () => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx={CX} cy="318" rx="76" ry="58" fill="url(#pele)" stroke="none" />
        <ellipse cx="252" cy="346" rx="14" ry="7" fill="#e58f90" opacity="0.55" stroke="none" />
        <ellipse cx="348" cy="346" rx="14" ry="7" fill="#e58f90" opacity="0.55" stroke="none" />
        <path d="M260 316 l18 10 l-18 10" stroke="#2a2230" strokeWidth="5" />
        <path d="M340 316 l-18 10 l18 10" stroke="#2a2230" strokeWidth="5" />
        <path d="M286 346 q7 9 14 0 q7 9 14 0" stroke="#9a5f63" strokeWidth="3.5" />
    </g>
);

const Corpinho = () => (
    <g className="personagem__bolinha-giro">
        <ellipse cx="258" cy="430" rx="22" ry="14" fill="#1f1826" stroke={CONTORNO} strokeWidth="2" />
        <ellipse cx="342" cy="430" rx="22" ry="14" fill="#1f1826" stroke={CONTORNO} strokeWidth="2" />
        <circle cx={CX} cy={CY} r="105" fill="url(#tecido)" stroke={CONTORNO} strokeWidth="3" />
        <path d="M206 372 C260 396 340 396 394 372" fill="none" stroke="#9d2033" strokeWidth="10" />
        <Rostinho />
        <path d={CABELO_DE_CIMA} fill={CABELO.medio} stroke={CABELO.sombra} strokeWidth="2" />
        <path d="M232 262 C252 238 284 230 312 232" fill="none" stroke={CABELO.claro} strokeWidth="7" strokeLinecap="round" />
        <path d={ANTENINHA} fill={CABELO.medio} stroke={CABELO.sombra} strokeWidth="2" />
        <circle cx="226" cy="384" r="13" fill="url(#pele)" stroke="#9a5f63" strokeWidth="1.5" />
        <circle cx="374" cy="384" r="13" fill="url(#pele)" stroke="#9a5f63" strokeWidth="1.5" />
        <Estrela x={CX} y={408} raio={13} cor="#c99a42" luz="#f4dc9c" />
    </g>
);

/**
 * A bolinha chibi do mergulho: no alto do pulo o corpo some numa fumacinha e ela cai girando como uma bola,
 * com linhas de queda em cima. As linhas não giram junto, para continuarem apontando para cima.
 */
export const Bolinha = () => (
    <g>
        <g className="personagem__bolinha">
            <g className="personagem__linhas-de-queda" stroke="#efe6f2" strokeWidth="5" strokeLinecap="round">
                {LINHAS_DE_QUEDA.map((d) => <path key={d} d={d} />)}
            </g>
            <Corpinho />
        </g>
        <g className="personagem__puf" fill="#fffdf4" stroke="#c9b8d0" strokeWidth="2">
            {FUMACA.map(({ cx, cy, r }) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />)}
        </g>
    </g>
);
