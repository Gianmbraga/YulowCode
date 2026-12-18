const ERRO_DE_CONEXAO = 'Sem conexão com o servidor do YulowCode. Ele está aberto?';

const lerLinhas = async (body, onEvento) => {
    const leitor = body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = '';

    while (true) {
        const { done, value } = await leitor.read();
        if (done) return;
        const linhas = (resto + value).split('\n');
        resto = linhas.pop();
        linhas.filter(Boolean).forEach((linha) => onEvento(JSON.parse(linha)));
    }
};

const getOpcoes = (method, data) => {
    if (data === undefined) return { method };
    return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
};

const requisitar = async (url, method, data) => {
    try {
        const response = await fetch(`/api${url}`, getOpcoes(method, data));
        const corpo = await response.json();
        if (!response.ok) return { success: false, data: null, message: corpo.mensagem };
        return { success: true, data: corpo, message: null };
    } catch {
        return { success: false, data: null, message: ERRO_DE_CONEXAO };
    }
};

export const getJson = (url) => requisitar(url, 'GET');

export const postJson = (url, data) => requisitar(url, 'POST', data);

export const putJson = (url, data) => requisitar(url, 'PUT', data);

export const deleteJson = (url) => requisitar(url, 'DELETE');

/** Envia um POST e entrega cada evento da resposta assim que ele chega. */
export const postStream = async (url, data, { onEvento, signal }) => {
    try {
        const response = await fetch(`/api${url}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal,
        });

        if (!response.ok) {
            const { mensagem } = await response.json();
            return { success: false, data: null, message: mensagem };
        }

        await lerLinhas(response.body, onEvento);
        return { success: true, data: null, message: null };
    } catch (erro) {
        if (signal?.aborted) return { success: true, data: null, message: null };
        return { success: false, data: null, message: ERRO_DE_CONEXAO };
    }
};
