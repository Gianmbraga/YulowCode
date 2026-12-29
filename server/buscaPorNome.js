import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { isSecreto, PASTAS_IGNORADAS } from './caminhos.js';

const MAXIMO_RESULTADOS = 80;
const MAXIMO_PASTAS = 20_000;
const TEMPO_MAXIMO_MS = 8_000;

// Além das de sempre, pastas enormes do Windows onde ninguém guarda projeto: só deixariam a busca lenta.
const PASTAS_DO_WINDOWS = new Set(['windows', 'appdata', '$recycle.bin', 'system volume information', 'programdata', 'recovery']);

const isIgnorada = (nome) => PASTAS_IGNORADAS.has(nome) || PASTAS_DO_WINDOWS.has(nome.toLowerCase());

const escaparRegex = (texto) => texto.replace(/[.+^${}()|[\]\\]/g, '\\$&');

// "Cadastro*Mudas", "*.csproj" e "index.?s" viram regra; sem * ou ?, vale qualquer nome que contenha o texto.
const criarRegra = (nome) => {
    const texto = nome.trim();
    if (!/[*?]/.test(texto)) return (alvo) => alvo.toLowerCase().includes(texto.toLowerCase());
    const regex = new RegExp(`^${escaparRegex(texto).replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');
    return (alvo) => regex.test(alvo);
};

const lerItens = (pasta) => readdir(pasta, { withFileTypes: true }).catch(() => []);

// Nome igual vem primeiro; depois, os mais perto da pasta de início.
const ordenar = (a, b) => Number(b.isExato) - Number(a.isExato) || a.profundidade - b.profundidade || a.caminho.localeCompare(b.caminho);

/**
 * Procura arquivos e pastas pelo nome a partir de uma pasta, em largura: as pastas de cima primeiro.
 * Pula node_modules, .git, pastas do Windows e segredos, e para num limite de tempo e de pastas.
 */
export const procurarPorNome = async ({ caminho, nome, tipo = 'ambos' }) => {
    const isPedido = criarRegra(nome);
    const nomeExato = nome.trim().toLowerCase();
    const inicio = Date.now();
    const fila = [{ pasta: caminho, profundidade: 0 }];
    const achados = [];
    let pastasLidas = 0;

    while (fila.length && achados.length < MAXIMO_RESULTADOS && pastasLidas < MAXIMO_PASTAS && Date.now() - inicio < TEMPO_MAXIMO_MS) {
        const { pasta, profundidade } = fila.shift();
        pastasLidas += 1;
        for (const item of await lerItens(pasta)) {
            const completo = path.join(pasta, item.name);
            const isPasta = item.isDirectory();
            if (item.isSymbolicLink() || isSecreto(completo)) continue;
            if (isPasta && isIgnorada(item.name)) continue;
            if (isPasta) fila.push({ pasta: completo, profundidade: profundidade + 1 });

            const isDoTipo = tipo === 'ambos' || (tipo === 'pasta') === isPasta;
            if (isDoTipo && isPedido(item.name)) {
                achados.push({ caminho: isPasta ? `${completo}\\` : completo, profundidade, isExato: item.name.toLowerCase() === nomeExato });
            }
        }
    }

    const isIncompleta = fila.length > 0 && achados.length < MAXIMO_RESULTADOS;
    const aviso = isIncompleta ? `\n\n[parei depois de olhar ${pastasLidas} pastas: se não achou, procure numa pasta mais específica]` : '';
    if (!achados.length) return `Nada com "${nome}" no nome em ${caminho}.${aviso}`;
    const lista = achados.sort(ordenar).map(({ caminho: achado }) => achado);
    const resto = achados.length >= MAXIMO_RESULTADOS ? `\n\n[mostrando os primeiros ${MAXIMO_RESULTADOS}: use um nome mais específico]` : '';
    return `${lista.join('\n')}${resto}${aviso}`;
};
