import { getTraco } from '../../utils/traco';
import { MaoErguida } from './mao';

export const CONTORNO = '#17111d';
export const PRETO = '#2a2230';
const PELE = '#f3d8cd';
const LINHA_PELE = '#9a5f63';
export const VERMELHO = '#b3263a';
const PRATA = '#c9c1d1';

export const Estrela = ({ x, y, raio, cor, luz }) => (
    <g transform={`translate(${x} ${y}) scale(${raio / 10})`} stroke={CONTORNO} strokeWidth={11 / raio}>
        <path fill={cor} d="M0 -10 L2.6 -3.4 L9.6 -3 L4.2 1.4 L6 8.2 L0 4.4 L-6 8.2 L-4.2 1.4 L-9.6 -3 L-2.6 -3.4Z" />
        <path fill={luz} stroke="none" d="M0 -10 L0 0 L-2.6 -3.4Z M9.6 -3 L0 0 L2.6 -3.4Z M6 8.2 L0 0 L4.2 1.4Z M-6 8.2 L0 0 L0 4.4Z M-9.6 -3 L0 0 L-4.2 1.4Z" />
    </g>
);

export const Fivela = ({ x, y, giro = 0 }) => (
    <g transform={`translate(${x} ${y}) rotate(${giro})`} fill="none" stroke={PRATA} strokeWidth="2.4">
        <rect x="-8" y="-7" width="16" height="14" rx="3" />
        <path d="M-8 0 h10" />
    </g>
);

// O mesmo traço duas vezes: contorno por baixo, cor por cima.
export const Membro = ({ d, cor, largura, linha = CONTORNO }) => (
    <g fill="none">
        <path d={d} stroke={linha} strokeWidth={largura + 2.6} />
        <path d={d} stroke={cor} strokeWidth={largura} />
    </g>
);

export const Rede = ({ d, largura }) => (
    <>
        <Membro d={d} cor={PELE} largura={largura} linha={LINHA_PELE} />
        <path d={d} fill="none" stroke="url(#rede)" strokeWidth={largura} />
    </>
);

const LUZES_MANGA = [getTraco([[136, 540], [142, 552], [162, 558]], 5, 'linha'), getTraco([[276, 543], [300, 541], [324, 537]], 5, 'linha')];
const DEDOS_APOIADOS = ['M322 558 q12 4 13 17', 'M337 555 q13 4 14 17', 'M351 550 q12 4 13 14'];

/** Antebraço deitado na borda da caixa: rede, luva e pontas dos dedos. */
const Antebraco = () => (
    <g>
        <Rede d="M176 548 C206 556 236 558 262 555" largura={34} />
        <Membro d="M150 528 C150 544 160 550 178 550" cor={PRETO} largura={42} />
        {DEDOS_APOIADOS.map((d) => <Membro key={d} d={d} cor={PELE} largura={10} linha={LINHA_PELE} />)}
        <Membro d="M268 555 C292 553 312 550 331 547" cor={PRETO} largura={33} />
        {LUZES_MANGA.map((d) => <path key={d} fill="#7c6d88" opacity="0.6" d={d} />)}
        <path fill="none" stroke={VERMELHO} strokeWidth="3" d="M264 540 q5 15 0 31" />
        <Fivela x={186} y={550} giro={8} />
    </g>
);

const AntebracoDireito = () => <g transform="translate(600 0) scale(-1 1)"><Antebraco /></g>;

export const BracosApoiados = () => <g><AntebracoDireito /><Antebraco /></g>;

export const BracoAcenando = () => (
    <g>
        <AntebracoDireito />
        <g className="personagem__braco">
            <Rede d="M134 546 C98 530 82 490 80 440" largura={34} />
            <g className="personagem__mao">
                <MaoErguida />
            </g>
            <Membro d="M150 528 C150 544 146 548 134 546" cor={PRETO} largura={42} />
        </g>
    </g>
);

export const BLUSA = 'M266 398 C252 424 224 428 194 438 C150 454 128 494 124 560 L124 640 L476 640 L476 560 C474 498 452 458 410 440 C380 428 348 424 334 398 Q300 416 266 398Z';
const LUZES = [
    getTraco([[200, 446], [164, 464], [142, 500], [136, 540]], 13, 'linha'),
    getTraco([[398, 446], [432, 460], [452, 486], [462, 520]], 8, 'linha'),
    getTraco([[232, 520], [252, 544], [282, 552]], 8, 'linha'),
    getTraco([[366, 516], [350, 540], [322, 550]], 7, 'linha'),
];
const DOBRAS = [
    getTraco([[200, 480], [192, 516], [198, 562]], 5, 'linha'),
    getTraco([[404, 478], [412, 514], [404, 562]], 5, 'linha'),
    getTraco([[214, 500], [232, 520], [262, 530]], 4, 'linha'),
    getTraco([[392, 498], [372, 520], [344, 530]], 4, 'linha'),
    getTraco([[176, 470], [168, 496], [172, 520]], 4, 'linha'),
];
const CORREIAS = ['M222 434 C238 470 262 498 288 512', 'M378 434 C362 470 338 498 312 512'];

export const Tronco = () => (
    <g>
        <path fill="url(#pele)" d="M272 316 C274 350 272 384 266 412 L334 412 C328 384 326 350 328 316Z" />
        <path fill="#c98f90" opacity="0.65" d="M270 330 C290 366 312 358 330 328 L330 388 Q298 384 270 356Z" />

        {/* Blusa de gola alta, com mangas fechadas */}
        <path fill="url(#tecido)" stroke={CONTORNO} strokeWidth="1.5" d={BLUSA} />
        {LUZES.map((d) => <path key={d} fill="#7c6d88" opacity="0.45" d={d} />)}
        {DOBRAS.map((d) => <path key={d} fill="#120c16" opacity="0.75" d={d} />)}
        <path fill={VERMELHO} d={`${getTraco([[252, 418], [264, 458], [296, 508]], 5, 'linha')}${getTraco([[348, 418], [336, 458], [304, 508]], 5, 'linha')}`} />

        {/* Arreio e argola */}
        <g fill="none">
            {CORREIAS.map((d) => (
                <g key={d}>
                    <path d={d} stroke="#6d5f78" strokeWidth="12" />
                    <path d={d} stroke="#1a141f" strokeWidth="10" />
                </g>
            ))}
            <circle cx="300" cy="516" r="12" stroke={CONTORNO} strokeWidth="6.5" />
            <circle cx="300" cy="516" r="12" stroke={PRATA} strokeWidth="4" />
        </g>
        <Fivela x={243} y={470} giro={56} />
        <Fivela x={357} y={470} giro={124} />

        {/* Gargantilha */}
        <path fill={PRETO} stroke={CONTORNO} strokeWidth="1.4" d="M267 374 Q300 394 333 372 Q334 390 338 404 Q300 424 262 404 Q266 390 267 374Z" />
        <path fill="#7c6d88" opacity="0.6" d={getTraco([[272, 384], [286, 392], [304, 394]], 5, 'linha')} />
        <Estrela x={300} y={404} raio={13} cor={VERMELHO} luz="#dd6a74" />
    </g>
);

// As costas da blusa, sem gola, arreio nem estrela: só a costura do meio e as dobras das omoplatas.
export const CostasDaBlusa = () => (
    <g>
        <path fill="url(#tecido)" stroke={CONTORNO} strokeWidth="1.5" d={BLUSA} />
        <path fill="#120c16" opacity="0.7" d={getTraco([[300, 420], [298, 500], [300, 570]], 4, 'linha')} />
        <path fill="#120c16" opacity="0.6" d={getTraco([[220, 468], [246, 500], [252, 540]], 5, 'linha')} />
        <path fill="#120c16" opacity="0.6" d={getTraco([[380, 468], [354, 500], [348, 540]], 5, 'linha')} />
        <path fill="#7c6d88" opacity="0.45" d={getTraco([[200, 452], [166, 476], [148, 520]], 10, 'linha')} />
    </g>
);
