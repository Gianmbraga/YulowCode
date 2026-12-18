import { randomUUID } from 'node:crypto';

// Sem resposta nesse tempo, vale como recusa, para a conversa não ficar presa.
const TEMPO_MAXIMO_MS = 10 * 60 * 1000;
const pendentes = new Map();

/**
 * Cria um pedido de aprovação e devolve { id, resposta }: resposta resolve com true (aplicar) ou false.
 * Se a conversa for interrompida, o pedido vira recusa.
 */
export const criarPedido = (signal) => {
    const id = randomUUID();
    const resposta = new Promise((resolver) => {
        const encerrar = (isAceita) => {
            clearTimeout(timer);
            signal.removeEventListener('abort', recusar);
            pendentes.delete(id);
            resolver(isAceita);
        };
        const recusar = () => encerrar(false);
        const timer = setTimeout(recusar, TEMPO_MAXIMO_MS);
        signal.addEventListener('abort', recusar, { once: true });
        pendentes.set(id, encerrar);
    });
    return { id, resposta };
};

/** A resposta que veio do clique na tela. Devolve false se o pedido não existe mais. */
export const responderPedido = (id, isAceita) => {
    const encerrar = pendentes.get(id);
    if (!encerrar) return false;
    encerrar(Boolean(isAceita));
    return true;
};
