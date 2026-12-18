import { getTraco } from '../../utils/traco';
import { CONTORNO, Fivela, Membro, PRETO, Rede, VERMELHO } from './roupa';

// Só aparecem no pulo: parada, ela fica atrás da caixa e o desenho termina na borda dela (y = 560).
const LUZ = '#7c6d88';

const espelhar = (lado) => (lado === 'direita' ? 'translate(600 0) scale(-1 1)' : undefined);

/** Uma junta: o CSS gira o grupo em volta de (x, y), sem precisar mudar as coordenadas do desenho. */
const Junta = ({ x, y, className, children }) => (
    <g transform={`translate(${x} ${y})`}>
        <g className={className}>
            <g transform={`translate(${-x} ${-y})`}>{children}</g>
        </g>
    </g>
);

const CINTURA = 'M194 548 C198 588 218 618 234 646 L366 646 C382 618 402 588 406 548Z';
const SAIA = 'M234 640 L366 640 C380 664 398 690 414 718 Q300 740 186 718 C202 690 220 664 234 640Z';
const BARRA = getTraco([[188, 714], [244, 728], [300, 732], [356, 728], [412, 714]], 7, 'linha');
const PREGAS = [
    getTraco([[262, 650], [252, 686], [240, 722]], 4, 'linha'),
    getTraco([[300, 652], [300, 690], [300, 728]], 4, 'linha'),
    getTraco([[338, 650], [348, 686], [360, 722]], 4, 'linha'),
];

const Cintura = () => (
    <g>
        <path fill="url(#tecido)" stroke={CONTORNO} strokeWidth="1.5" d={CINTURA} />
        {/* Sombra embaixo do peito: esconde a emenda com a blusa, que termina na borda da caixa. */}
        <path fill="#120c16" opacity="0.55" d="M196 556 Q300 574 404 556 L400 578 Q300 598 200 578Z" />
        <path fill={LUZ} opacity="0.45" d={getTraco([[212, 580], [222, 606], [240, 628]], 7, 'linha')} />
        <path fill={VERMELHO} stroke={CONTORNO} strokeWidth="1.4" d="M232 630 Q300 642 368 630 L370 648 Q300 660 230 648Z" />
        <Fivela x={300} y={645} />
    </g>
);

const Saia = () => (
    <Junta x={300} y={640} className="personagem__saia">
        <path fill="url(#tecido)" stroke={CONTORNO} strokeWidth="1.5" d={SAIA} />
        {PREGAS.map((d) => <path key={d} fill="#120c16" opacity="0.8" d={d} />)}
        <path fill={VERMELHO} d={BARRA} />
    </Junta>
);

// Quadril em (266, 708) e joelho em (262, 788). O CSS dobra as duas juntas durante o pulo.
const Perna = ({ lado }) => (
    <g transform={espelhar(lado)}>
        <Junta x={266} y={708} className={`personagem__coxa personagem__coxa--${lado}`}>
            <Junta x={262} y={788} className={`personagem__canela personagem__canela--${lado}`}>
                <Rede d="M262 788 C262 812 262 836 262 860" largura={38} />
                <Membro d="M262 824 C262 840 262 854 262 868" cor={PRETO} largura={42} />
                <path fill={PRETO} stroke={CONTORNO} strokeWidth="1.5" d="M242 864 C236 884 250 896 266 894 C282 892 286 878 280 864Z" />
                <path fill="none" stroke={VERMELHO} strokeWidth="3" d="M241 820 q21 6 42 0" />
                <path fill={LUZ} opacity="0.6" d={getTraco([[252, 836], [251, 852], [253, 866]], 4, 'linha')} />
                <Fivela x={262} y={846} />
            </Junta>
            <Rede d="M266 708 C265 734 263 760 262 788" largura={44} />
        </Junta>
    </g>
);

// Cotovelo em (140, 570): a manga fica parada e o antebraço balança.
const BracoNoAr = ({ lado }) => (
    <g transform={espelhar(lado)}>
        <Junta x={140} y={570} className="personagem__antebraco">
            <Rede d="M136 572 C124 592 112 610 100 626" largura={30} />
            <path fill={PRETO} stroke={CONTORNO} strokeWidth="1.5" d="M84 622 C76 636 80 654 92 660 C104 664 116 654 116 640 C116 628 104 618 84 622Z" />
            <path fill={LUZ} opacity="0.6" d={getTraco([[90, 632], [88, 646], [94, 654]], 4, 'linha')} />
        </Junta>
        <Membro d="M150 528 C150 548 146 562 138 574" cor={PRETO} largura={42} />
        <Fivela x={142} y={562} giro={70} />
    </g>
);

export const CorpoNoAr = () => (
    <g className="personagem__pernas">
        <Perna lado="esquerda" />
        <Perna lado="direita" />
        <Saia />
        <Cintura />
    </g>
);

export const BracosNoAr = () => <g><BracoNoAr lado="esquerda" /><BracoNoAr lado="direita" /></g>;
