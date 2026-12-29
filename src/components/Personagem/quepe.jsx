import { criarSorteio, getTraco } from '../../utils/traco';
import { Estrela } from './roupa';

const CONTORNO = '#17111d';
const COPA = 'M208 160 C176 132 180 78 250 52 C322 28 424 48 436 102 C441 128 420 146 396 156 C340 132 262 136 208 160Z';
const FAIXA = 'M207 152 C262 124 344 122 398 148 C401 158 400 166 396 173 C340 150 264 154 210 180 C205 170 204 160 207 152Z';
const ABA = 'M200 178 C226 148 358 140 404 168 C412 182 396 192 374 190 C332 176 266 180 228 203 C206 206 192 192 200 178Z';

const DOBRAS = [
    getTraco([[392, 148], [410, 122], [404, 92], [380, 70]], 7, 'linha'),
    getTraco([[368, 138], [382, 112], [374, 86], [350, 66]], 5, 'linha'),
    getTraco([[226, 148], [212, 124], [220, 98], [244, 78]], 6, 'linha'),
    getTraco([[300, 130], [314, 112], [346, 102], [372, 108]], 4, 'linha'),
];
const LUZES = [
    getTraco([[206, 112], [232, 78], [282, 58], [336, 54]], 15, 'linha'),
    getTraco([[222, 120], [248, 92], [290, 76], [328, 74]], 5, 'linha'),
    getTraco([[396, 78], [420, 92], [426, 112], [414, 132]], 5, 'linha'),
];

const criarPetalas = () => {
    const sortear = criarSorteio(41);
    return Array.from({ length: 24 }, (_, i) => {
        const giro = i * 30 + (i > 11 ? 15 : 0) + sortear(-6, 6);
        const tamanho = (i > 11 ? 33 : 43) * sortear(0.9, 1.08);
        return { giro, isFrente: i > 11, forma: `M0 -5 C${-9 - sortear(0, 3)} ${-tamanho * 0.5} ${-7} ${-tamanho} ${sortear(-2, 2)} ${-tamanho} C8 ${-tamanho} ${10 + sortear(0, 3)} ${-tamanho * 0.5} 0 -5Z`, risco: getTraco([[0, -9], [sortear(-2, 2), -tamanho * 0.5], [sortear(-1, 1), -tamanho * 0.85]], 1.6, 'linha') };
    });
};
const PETALAS = criarPetalas();

const Flor = () => (
    <g className="personagem__presilha" transform="translate(206 130)">
        {PETALAS.map(({ giro, isFrente, forma, risco }) => (
            <g key={giro} transform={`rotate(${giro})`}>
                <path fill={isFrente ? '#c93746' : '#9c2031'} stroke="#5c0f1d" strokeWidth="0.9" d={forma} />
                <path fill="#6f1424" d={risco} />
            </g>
        ))}
        <ellipse rx="9" ry="10" fill="#1d1520" />
        <ellipse cx="-2" cy="-3" rx="4" ry="4" fill="#4a3a50" />
    </g>
);

const Laco = () => (
    <g fill="#2a2230" stroke={CONTORNO} strokeWidth="1.2">
        <path d={getTraco([[200, 138], [170, 160], [158, 196], [164, 240]], 30)} />
        <path d={getTraco([[200, 140], [176, 172], [174, 210], [188, 246]], 22)} />
        <path d="M206 140 C194 104 166 86 142 98 C134 122 168 152 206 140Z" />
        <path stroke="none" fill="#5b4d66" d={getTraco([[150, 106], [172, 112], [192, 130]], 6, 'linha')} />
    </g>
);

export const Quepe = () => (
    <g>
        <Laco />
        <path fill="url(#tecido)" stroke={CONTORNO} strokeWidth="1.5" d={COPA} />
        {LUZES.map((d) => <path key={d} fill="#8d7e98" opacity="0.5" d={d} />)}
        {DOBRAS.map((d) => <path key={d} fill="#120c16" opacity="0.8" d={d} />)}

        <path fill="#9d2033" stroke={CONTORNO} strokeWidth="1.2" d={FAIXA} />
        <path fill="#d3495a" opacity="0.8" d={getTraco([[222, 156], [280, 136], [340, 138], [390, 156]], 5, 'linha')} />
        <path fill="#5c0f1d" d={getTraco([[212, 170], [270, 147], [340, 146], [396, 165]], 5, 'linha')} />

        <path fill="#1f1826" stroke={CONTORNO} strokeWidth="1.5" d={ABA} />
        <path fill="#a596b0" opacity="0.6" d={getTraco([[216, 184], [268, 161], [340, 157], [392, 172]], 9, 'linha')} />
        {/* Na frente do quepe: some quando ela fica de costas na cambalhota. A flor fica de lado e continua. */}
        <g className="personagem__estrela-quepe"><Estrela x={302} y={144} raio={20} cor="#c99a42" luz="#f4dc9c" /></g>
        <Flor />
    </g>
);
