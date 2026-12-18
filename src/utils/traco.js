const PASSOS_POR_TRECHO = 5;

// Espessura ao longo do traço (0 a 1): a mecha nasce cheia e termina em ponta, a linha afina nos dois lados.
const PERFIS = {
    mecha: (t) => Math.min(1, 0.45 + t * 2.6) * (1 - t ** 2.4),
    linha: (t) => Math.sin(Math.PI * t) ** 0.8,
};

const interpolar = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3);

// Curva suave (Catmull-Rom) que passa por todos os pontos.
const getCurva = (pontos) => {
    const p = [pontos[0], ...pontos, pontos.at(-1)];
    const curva = [];
    for (let i = 1; i < p.length - 2; i++) {
        for (let passo = 0; passo < PASSOS_POR_TRECHO; passo++) {
            const t = passo / PASSOS_POR_TRECHO;
            curva.push([0, 1].map((eixo) => interpolar(p[i - 1][eixo], p[i][eixo], p[i + 1][eixo], p[i + 2][eixo], t)));
        }
    }
    return [...curva, pontos.at(-1)];
};

const formatar = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

const suavizar = (pontos) => pontos.slice(1, -1).map((ponto, i) => {
    const proximo = pontos[i + 2];
    return `Q${formatar(ponto)} ${formatar([(ponto[0] + proximo[0]) / 2, (ponto[1] + proximo[1]) / 2])}`;
}).join('');

/** Gera um traço de pincel: uma forma que varia de espessura ao longo dos pontos. */
export const getTraco = (pontos, largura, perfil = 'mecha') => {
    const curva = getCurva(pontos);
    const lados = curva.map(([x, y], i) => {
        const [xa, ya] = curva[Math.max(0, i - 1)];
        const [xb, yb] = curva[Math.min(curva.length - 1, i + 1)];
        const tamanho = Math.hypot(xb - xa, yb - ya) || 1;
        const metade = (PERFIS[perfil](i / (curva.length - 1)) * largura) / 2;
        const dx = (-(yb - ya) / tamanho) * metade;
        const dy = ((xb - xa) / tamanho) * metade;
        return { ida: [x + dx, y + dy], volta: [x - dx, y - dy] };
    });
    const ida = lados.map((lado) => lado.ida);
    const volta = lados.map((lado) => lado.volta).reverse();
    return `M${formatar(ida[0])}${suavizar(ida)}L${formatar(ida.at(-1))}L${formatar(volta[0])}${suavizar(volta)}L${formatar(volta.at(-1))}Z`;
};

/** Sorteio com semente: o desenho sai sempre igual. */
export const criarSorteio = (semente) => {
    let estado = semente;
    return (min, max) => {
        estado = (estado * 16807) % 2147483647;
        return min + (estado / 2147483647) * (max - min);
    };
};
