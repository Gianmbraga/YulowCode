const HORA = { hour: '2-digit', minute: '2-digit' };

const isMesmoDia = (a, b) => a.toDateString() === b.toDateString();

/** "hoje 14:20", "ontem", "12/12" ou "12/12/2025" quando é de outro ano. */
export const formatarQuando = (iso, agora = new Date()) => {
    const data = new Date(iso);
    const ontem = new Date(agora);
    ontem.setDate(agora.getDate() - 1);

    if (isMesmoDia(data, agora)) return `hoje ${data.toLocaleTimeString('pt-BR', HORA)}`;
    if (isMesmoDia(data, ontem)) return 'ontem';
    const isMesmoAno = data.getFullYear() === agora.getFullYear();
    return data.toLocaleDateString('pt-BR', isMesmoAno ? { day: '2-digit', month: '2-digit' } : { dateStyle: 'short' });
};
