/** Baixa um texto como arquivo, pelo próprio navegador: nada passa pelo servidor. */
export const baixarTexto = ({ nome, texto, tipo = 'text/plain' }) => {
    const endereco = URL.createObjectURL(new Blob([texto], { type: `${tipo};charset=utf-8` }));
    const link = Object.assign(document.createElement('a'), { href: endereco, download: nome });
    link.click();
    URL.revokeObjectURL(endereco);
};
