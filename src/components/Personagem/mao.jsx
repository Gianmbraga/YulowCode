import { getTraco } from '../../utils/traco';

const PELE = '#f3d8cd';
const LINHA_PELE = '#9a5f63';
const CONTORNO = '#17111d';
const PRETO = '#2a2230';

// Palma virada para a frente: mindinho à esquerda, indicador à direita, ao lado do polegar.
// [x, y] da base, inclinação em graus, comprimento e largura.
const DEDOS = [
    { base: [61, 376], giro: -16, comprimento: 27, largura: 11 },
    { base: [73, 372], giro: -6, comprimento: 36, largura: 12 },
    { base: [86, 371], giro: 2, comprimento: 40, largura: 12.5 },
    { base: [98, 374], giro: 11, comprimento: 35, largura: 12 },
];
const POLEGAR = { base: [104, 398], giro: 52, comprimento: 30, largura: 13 };

// Afina da base para a ponta, que é redonda.
const getFormaDoDedo = ({ comprimento, largura }) => {
    const base = largura / 2;
    const ponta = largura * 0.4;
    return `M${-base} 4 L${-ponta} ${-comprimento + ponta} A${ponta} ${ponta} 0 0 1 ${ponta} ${-comprimento + ponta} L${base} 4Z`;
};

const Dedo = ({ base: [x, y], giro, comprimento, largura }) => (
    <g transform={`translate(${x} ${y}) rotate(${giro})`}>
        <path d={getFormaDoDedo({ comprimento, largura })} fill={PELE} stroke={LINHA_PELE} strokeWidth="1.3" />
        {/* Dobra da junta e a unha, que dão volume ao dedo. */}
        <path d={`M${-largura * 0.28} ${-comprimento * 0.45} q${largura * 0.28} 2.5 ${largura * 0.56} 0`} fill="none" stroke={LINHA_PELE} strokeWidth="1" opacity="0.7" />
        <ellipse cx="0" cy={-comprimento + largura * 0.55} rx={largura * 0.24} ry={largura * 0.3} fill="#fbe9e1" stroke="#d9a9a6" strokeWidth="0.8" />
    </g>
);

const LUVA = 'M52 380 Q80 362 108 378 C114 398 109 420 100 438 Q80 446 61 438 C50 418 46 398 52 380Z';

/** Mão erguida com a luva sem dedos: os dedos saem por cima da luva. */
export const MaoErguida = () => (
    <g>
        <Dedo {...POLEGAR} />
        {DEDOS.map((dedo) => <Dedo key={dedo.base.join()} {...dedo} />)}
        <path fill={PRETO} stroke={CONTORNO} strokeWidth="1.4" d={LUVA} />
        <path fill="none" stroke="#5b4d66" strokeWidth="2.2" d="M56 384 Q80 368 104 382" />
        <path fill="#7c6d88" opacity="0.6" d={getTraco([[60, 392], [60, 412], [68, 430]], 5, 'linha')} />
    </g>
);
