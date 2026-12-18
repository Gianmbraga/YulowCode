import { getTraco } from '../../utils/traco';

const LINHA = '#6b4c36';
const TONS = { fundo: '#ddc28c', sombra: '#e7cf96', medio: '#f2dda8', claro: '#ffebba' };

// Cada mecha leva uma sombra de um lado e um fio a caneta por dentro, que acabam antes da ponta.
const criarMecha = (tom, largura, pontos) => {
    const deslocar = (distancia) => pontos.map(([x, y], i) => {
        const [xAnterior, yAnterior] = pontos[Math.max(0, i - 1)];
        return i < pontos.length - 1 ? [x + distancia, y] : [(x + xAnterior) / 2 + distancia, (y + yAnterior) / 2];
    });

    return {
        tom,
        d: getTraco(pontos, largura),
        sombra: getTraco(deslocar(largura * 0.2), largura * 0.24, 'linha'),
        fio: getTraco(deslocar(largura * -0.14), 1.8, 'linha'),
    };
};

const Mechas = ({ mechas }) => mechas.map(({ d, tom, sombra, fio }) => (
    <g key={d}>
        <path d={d} fill={TONS[tom]} stroke={LINHA} strokeWidth="1.1" />
        <path d={sombra} fill="#b98f52" opacity="0.26" />
        <path d={fio} fill={LINHA} opacity="0.7" />
    </g>
));

// Brilho em pinceladas curtas, lado a lado: [x, y, altura, largura].
const Brilhos = ({ pinceladas }) => (
    <g fill="#fffdf4" opacity="0.8">
        {pinceladas.map(([x, y, altura, largura]) => <path key={x} d={getTraco([[x + 3, y], [x, y + altura / 2], [x - 4, y + altura]], largura, 'linha')} />)}
    </g>
);

// Cabelo longo e solto. Os lados são diferentes de propósito: espelhado parece recorte.
const COSTAS = {
    esquerda: [
        criarMecha('fundo', 90, [[232, 180], [168, 260], [150, 370], [130, 460], [92, 530]]),
        criarMecha('sombra', 56, [[226, 180], [158, 250], [138, 340], [114, 420], [52, 462]]),
        criarMecha('sombra', 60, [[230, 180], [174, 280], [164, 390], [146, 480], [98, 546]]),
        criarMecha('medio', 50, [[222, 182], [162, 262], [150, 350], [132, 434], [78, 506]]),
        criarMecha('medio', 24, [[216, 196], [160, 270], [142, 330], [112, 374], [70, 384]]),
        criarMecha('claro', 44, [[228, 184], [180, 270], [168, 360], [158, 440], [122, 516]]),
    ],
    direita: [
        criarMecha('fundo', 90, [[368, 180], [432, 260], [450, 370], [470, 460], [506, 532]]),
        criarMecha('sombra', 56, [[374, 180], [442, 250], [462, 336], [488, 410], [550, 444]]),
        criarMecha('sombra', 60, [[370, 180], [424, 280], [434, 390], [454, 480], [504, 544]]),
        criarMecha('medio', 50, [[378, 182], [438, 262], [452, 352], [472, 430], [526, 488]]),
        criarMecha('medio', 24, [[384, 196], [438, 262], [456, 316], [484, 352], [524, 356]]),
        criarMecha('claro', 44, [[372, 184], [420, 270], [432, 360], [444, 440], [484, 508]]),
    ],
};
const BRILHOS_COSTAS = {
    esquerda: [[152, 286, 30, 8], [166, 278, 34, 11], [182, 282, 24, 7]],
    direita: [[422, 280, 24, 7], [438, 274, 34, 11], [452, 284, 28, 8]],
};

export const CabeloSolto = ({ lado }) => (
    <g className={`personagem__cabelo personagem__cabelo--${lado}`}>
        <Mechas mechas={COSTAS[lado]} />
        <Brilhos pinceladas={BRILHOS_COSTAS[lado]} />
    </g>
);

const NUCA = `${getTraco([[238, 200], [214, 300], [236, 400], [262, 470]], 74)}${getTraco([[362, 200], [388, 300], [366, 400], [340, 464]], 74)}M220 210 C212 290 222 360 246 420 L354 420 C380 360 388 290 380 210Z`;

export const Nuca = () => <path d={NUCA} fill={TONS.fundo} />;

// Duas mechas caem sobre os ombros e outras duas abraçam o queixo.
const LATERAIS = [
    criarMecha('sombra', 46, [[232, 196], [202, 280], [204, 380], [214, 456], [176, 520]]),
    criarMecha('medio', 38, [[228, 198], [196, 276], [194, 360], [198, 426], [156, 474]]),
    criarMecha('claro', 36, [[234, 200], [208, 280], [218, 352], [272, 406]]),
    criarMecha('medio', 22, [[234, 202], [216, 276], [228, 336], [264, 374]]),
    criarMecha('sombra', 46, [[368, 194], [398, 280], [396, 376], [390, 452], [426, 512]]),
    criarMecha('medio', 38, [[372, 196], [404, 272], [406, 356], [404, 420], [446, 462]]),
    criarMecha('claro', 34, [[366, 198], [392, 276], [382, 348], [334, 402]]),
    criarMecha('medio', 20, [[366, 200], [384, 272], [372, 330], [342, 368]]),
];

export const MechasLaterais = () => <g className="personagem__mecha"><Mechas mechas={LATERAIS} /></g>;

// Franja cheia, jogada para a esquerda, com as pontas das têmporas virando para fora.
const BASE_FRANJA = 'M210 184 L390 176 C396 204 394 224 388 238 C372 226 340 222 316 230 C290 224 252 228 216 244 C207 224 206 204 210 184Z';
const FRANJA = [
    criarMecha('sombra', 30, [[244, 186], [218, 236], [206, 276], [174, 296], [146, 274]]),
    criarMecha('sombra', 30, [[358, 182], [384, 232], [396, 272], [430, 290], [456, 266]]),
    criarMecha('medio', 36, [[258, 182], [236, 212], [220, 238], [208, 264]]),
    criarMecha('medio', 34, [[358, 178], [374, 206], [382, 232], [380, 264]]),
    criarMecha('medio', 40, [[288, 180], [268, 212], [246, 236], [222, 256]]),
    criarMecha('medio', 34, [[346, 178], [354, 206], [352, 232], [342, 256]]),
    criarMecha('claro', 42, [[314, 178], [300, 212], [278, 238], [250, 258]]),
    criarMecha('claro', 40, [[334, 178], [328, 210], [314, 240], [288, 268]]),
];
const BRILHOS_FRANJA = [[238, 206, 24, 7], [252, 202, 26, 9], [272, 202, 24, 8], [286, 198, 30, 11], [301, 200, 24, 7], [318, 198, 28, 9], [332, 196, 24, 7], [354, 196, 26, 8], [372, 200, 22, 7]];

/** Contorno único da franja, usado para a sombra dela no rosto. */
export const SOMBRA_FRANJA = [BASE_FRANJA, ...FRANJA.map(({ d }) => d)].join('');

export const Franja = () => (
    <g>
        <path d={BASE_FRANJA} fill={TONS.sombra} />
        <Mechas mechas={FRANJA} />
        <Brilhos pinceladas={BRILHOS_FRANJA} />
    </g>
);

// O alto da cabeça fica sempre sob o quepe; só aparece quando ele voa no pulo.
const TOPO = 'M206 200 C198 140 236 98 300 96 C366 94 404 136 396 194Z';
const FIOS_DO_TOPO = [
    getTraco([[296, 106], [264, 128], [244, 158], [232, 192]], 2, 'linha'),
    getTraco([[300, 106], [294, 136], [290, 164], [286, 188]], 2, 'linha'),
    getTraco([[304, 106], [338, 128], [358, 158], [368, 190]], 2, 'linha'),
];
const BRILHOS_TOPO = [[262, 122, 20, 7], [280, 114, 24, 9], [318, 114, 22, 8], [336, 120, 18, 6]];

export const Topo = () => (
    <g>
        <path d={TOPO} fill={TONS.medio} stroke={LINHA} strokeWidth="1.1" />
        {FIOS_DO_TOPO.map((d) => <path key={d} d={d} fill={LINHA} opacity="0.6" />)}
        <Brilhos pinceladas={BRILHOS_TOPO} />
    </g>
);

// Vista de costas, para o meio da cambalhota: o cabelo cobre o rosto e desce pelas costas.
const BASE_COSTAS = 'M206 190 C196 110 246 66 300 66 C356 66 404 110 396 190 C404 270 400 350 386 430 L214 430 C200 350 196 270 206 190Z';
const MECHAS_COSTAS = [
    criarMecha('sombra', 62, [[262, 78], [222, 180], [212, 300], [204, 400], [180, 470]]),
    criarMecha('sombra', 62, [[338, 78], [378, 180], [388, 300], [396, 400], [420, 470]]),
    criarMecha('medio', 58, [[280, 72], [252, 180], [244, 300], [238, 410], [226, 480]]),
    criarMecha('medio', 58, [[320, 72], [348, 180], [356, 300], [362, 410], [376, 480]]),
    criarMecha('claro', 60, [[296, 70], [290, 180], [286, 300], [282, 420], [276, 494]]),
    criarMecha('claro', 50, [[306, 70], [314, 180], [318, 300], [322, 410], [330, 486]]),
];
const BRILHOS_DE_COSTAS = [[250, 120, 30, 9], [268, 112, 34, 11], [300, 108, 34, 11], [330, 112, 30, 9], [348, 120, 26, 7]];

export const CabeloDeCostas = () => (
    <g>
        <path d={BASE_COSTAS} fill={TONS.fundo} />
        <Mechas mechas={MECHAS_COSTAS} />
        <Brilhos pinceladas={BRILHOS_DE_COSTAS} />
    </g>
);
