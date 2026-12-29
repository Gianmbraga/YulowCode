// Só avisa quando a pessoa não está olhando para o YulowCode: com a janela em foco, a própria tela já mostra.
export const isJanelaAusente = () => document.hidden || !document.hasFocus();

/** Pede permissão de notificação uma vez. Precisa vir de um clique ou tecla, senão o navegador ignora. */
export const pedirPermissao = () => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
};

// Duas notas curtas, feitas na hora: não precisa de arquivo de som.
const tocarSom = () => {
    const contexto = new AudioContext();
    [660, 880].forEach((frequencia, posicao) => {
        const nota = contexto.createOscillator();
        const volume = contexto.createGain();
        const inicio = contexto.currentTime + posicao * 0.16;
        nota.frequency.value = frequencia;
        volume.gain.setValueAtTime(0.0001, inicio);
        volume.gain.exponentialRampToValueAtTime(0.12, inicio + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.3);
        nota.connect(volume).connect(contexto.destination);
        nota.start(inicio);
        nota.stop(inicio + 0.32);
    });
    setTimeout(() => contexto.close(), 1000);
};

const mostrarNotificacao = ({ titulo, texto }) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const notificacao = new Notification(titulo, { body: texto, icon: '/yulow.ico', tag: 'yulowcode' });
    notificacao.onclick = () => {
        window.focus();
        notificacao.close();
    };
};

/** Toca o som e mostra a notificação do Windows, se a janela não estiver em foco. */
export const avisar = ({ titulo, texto }) => {
    if (!isJanelaAusente()) return;
    tocarSom();
    mostrarNotificacao({ titulo, texto: texto.length > 140 ? `${texto.slice(0, 139)}…` : texto });
};
