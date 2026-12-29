const MB = 1024 * 1024;
export const TAMANHO_MAXIMO_TEXTO = 200_000;
const TAMANHO_MAXIMO_IMAGEM = 20 * MB;
const TAMANHO_MAXIMO_PDF = 10 * MB;
const TAMANHO_MAXIMO_DOCUMENTO = 20 * MB;
// Soma do que vai num envio; o servidor aceita até 40 MB por mensagem.
export const TAMANHO_MAXIMO_ENVIO = 25 * MB;
const LINHAS_DE_TEXTO_GRANDE = 15;
const CARACTERES_DE_TEXTO_GRANDE = 1_500;
// Acima disso o Claude reduz a imagem de qualquer jeito; reduzir aqui deixa o envio bem menor.
const LADO_MAXIMO_IMAGEM = 1568;
const TIPOS_DE_IMAGEM = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const contarLinhas = (texto) => texto.split('\n').length;

export const formatarLinhas = (texto) => {
    const linhas = contarLinhas(texto);
    return `${linhas} ${linhas === 1 ? 'linha' : 'linhas'}`;
};

const formatarMegas = (bytes) => `${(bytes / MB).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;

// Base64 ocupa 4 caracteres a cada 3 bytes.
const getBytesDoBase64 = (dados) => Math.floor((dados.length * 3) / 4);

/** O que aparece no chip e no histórico ao lado do nome. */
export const descreverAnexo = (anexo) => {
    if (anexo.tipo === 'imagem') return 'imagem';
    if (anexo.tipo === 'pdf') return anexo.dados ? `PDF · ${formatarMegas(getBytesDoBase64(anexo.dados))}` : 'PDF';
    return formatarLinhas(anexo.conteudo);
};

/** Quanto o anexo pesa no envio. */
export const getTamanhoNoEnvio = (anexo) => (anexo.conteudo ?? anexo.dados ?? '').length;

/** Texto colado que deixaria o campo enorme vira anexo. */
export const isTextoGrande = (texto) => contarLinhas(texto) > LINHAS_DE_TEXTO_GRANDE || texto.length > CARACTERES_DE_TEXTO_GRANDE;

// Byte nulo não aparece em texto: é o sinal mais simples de arquivo binário.
const isBinario = (conteudo) => conteudo.includes('\u0000');

// Word e Excel são zip: viram texto no servidor antes de virar anexo.
export const isDocumento = (arquivo) => /\.(docx|xlsx|xlsm)$/i.test(arquivo.name);

const isPdf = (arquivo) => arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name);

const lerComoDataUrl = (blob) => new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(leitor.result);
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.readAsDataURL(blob);
});

const separarDataUrl = (dataUrl) => {
    const [cabecalho, dados] = dataUrl.split(',');
    return { mediaType: cabecalho.slice('data:'.length, cabecalho.indexOf(';')), dados };
};

// Print e PNG continuam PNG, porque texto fica nítido; foto vira JPEG, que é bem menor.
const reduzirImagem = async (arquivo) => {
    const bitmap = await createImageBitmap(arquivo);
    const escala = Math.min(1, LADO_MAXIMO_IMAGEM / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL(arquivo.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
};

const lerImagem = async (arquivo) => {
    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) return { erro: `"${arquivo.name}" passa de 20 MB.` };
    const previa = await reduzirImagem(arquivo);
    return { anexo: { tipo: 'imagem', nome: arquivo.name || 'print.png', ...separarDataUrl(previa), previa } };
};

const lerPdf = async (arquivo) => {
    if (arquivo.size > TAMANHO_MAXIMO_PDF) return { erro: `"${arquivo.name}" passa de 10 MB.` };
    const { dados } = separarDataUrl(await lerComoDataUrl(arquivo));
    return { anexo: { tipo: 'pdf', nome: arquivo.name, mediaType: 'application/pdf', dados } };
};

// Ainda não é anexo: o hook manda ao servidor, que devolve o texto.
const lerDocumento = async (arquivo) => {
    if (arquivo.size > TAMANHO_MAXIMO_DOCUMENTO) return { erro: `"${arquivo.name}" passa de 20 MB.` };
    const { dados } = separarDataUrl(await lerComoDataUrl(arquivo));
    return { documento: { nome: arquivo.name, dados } };
};

const lerTexto = async (arquivo) => {
    if (arquivo.size > TAMANHO_MAXIMO_TEXTO) return { erro: `"${arquivo.name}" passa de 200 KB.` };
    const conteudo = await arquivo.text();
    if (isBinario(conteudo)) return { erro: `"${arquivo.name}" não é texto, imagem, PDF, Word nem Excel.` };
    return { anexo: { tipo: 'texto', nome: arquivo.name, conteudo } };
};

/**
 * Lê um arquivo do computador ou da área de transferência e devolve { anexo } ou { erro }.
 * Word e Excel voltam como { documento }, que ainda precisa ser convertido em texto pelo servidor.
 */
export const lerArquivo = async (arquivo) => {
    try {
        if (TIPOS_DE_IMAGEM.includes(arquivo.type)) return await lerImagem(arquivo);
        if (isPdf(arquivo)) return await lerPdf(arquivo);
        if (isDocumento(arquivo)) return await lerDocumento(arquivo);
        return await lerTexto(arquivo);
    } catch {
        return { erro: `Não consegui ler "${arquivo.name}".` };
    }
};

/** Versão curta da pergunta, para mostrar numa linha. */
export const resumirPergunta = ({ texto, anexos = [] }) => {
    const nomes = anexos.map(({ nome }) => nome).join(', ');
    if (!texto) return nomes;
    return anexos.length ? `${texto} (+ ${nomes})` : texto;
};

/** Só o que o servidor usa: sem id e sem a prévia da tela. */
export const prepararParaEnvio = ({ tipo, nome, conteudo, mediaType, dados }) => ({ tipo, nome, conteudo, mediaType, dados });

/** Endereço da imagem: a prévia de quem acabou de enviar ou o arquivo guardado pelo servidor. */
export const getEnderecoAnexo = ({ previa, arquivo }) => previa ?? (arquivo && `/api/anexos/${arquivo}`);
