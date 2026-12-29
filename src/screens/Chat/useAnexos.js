import { useState } from 'react';
import { documentosAPI } from '../../services/DocumentosAPI';
import { getTamanhoNoEnvio, isDocumento, lerArquivo, TAMANHO_MAXIMO_ENVIO, TAMANHO_MAXIMO_TEXTO } from '../../utils/anexos';

const getTamanhoTotal = (anexos) => anexos.reduce((total, anexo) => total + getTamanhoNoEnvio(anexo), 0);

const criarAnexo = (anexo) => ({ id: crypto.randomUUID(), ...anexo });

// Word e Excel viram um anexo de texto comum: mesmo chip, mesmo histórico e mesma busca.
const converterDocumento = async ({ nome, dados }) => {
    const response = await documentosAPI.postTexto({ nome, dados });
    if (!response.success) return { erro: response.message };
    const conteudo = response.data.texto.trim();
    if (!conteudo) return { erro: `"${nome}" não tem texto.` };
    if (conteudo.length > TAMANHO_MAXIMO_TEXTO) return { erro: `O texto de "${nome}" passa de 200 KB. Peça para a Yulow ler pelo caminho do arquivo, que vai em partes.` };
    return { anexo: { tipo: 'texto', nome, conteudo } };
};

const converterSeDocumento = (lido) => (lido.documento ? converterDocumento(lido.documento) : lido);

export const useAnexos = () => {
    const [anexos, setAnexos] = useState([]);
    const [aviso, setAviso] = useState(null);

    const incluir = (novos) => {
        if (getTamanhoTotal([...anexos, ...novos]) > TAMANHO_MAXIMO_ENVIO) {
            return setAviso('Os anexos ficariam grandes demais para uma mensagem. Tire algum antes de colocar outro.');
        }
        setAnexos((atuais) => [...atuais, ...novos.map(criarAnexo)]);
    };

    const colarTexto = (conteudo) => {
        setAviso(null);
        if (conteudo.length > TAMANHO_MAXIMO_TEXTO) return setAviso('O texto colado passa de 200 KB.');
        const colados = anexos.filter(({ nome }) => nome.startsWith('Texto colado')).length;
        incluir([{ tipo: 'texto', nome: colados ? `Texto colado ${colados + 1}` : 'Texto colado', conteudo }]);
    };

    const anexarArquivos = async (arquivos) => {
        const lista = [...arquivos];
        // Converter uma planilha grande leva alguns segundos: o aviso mostra que o clipe não travou.
        setAviso(lista.some(isDocumento) ? 'Convertendo o documento...' : null);
        const lidos = await Promise.all(lista.map(async (arquivo) => converterSeDocumento(await lerArquivo(arquivo))));
        const erro = lidos.find(({ erro }) => erro)?.erro;
        // Os arquivos bons entram mesmo quando algum é recusado.
        setAviso(erro ?? null);
        incluir(lidos.filter(({ anexo }) => anexo).map(({ anexo }) => anexo));
    };

    const remover = (id) => setAnexos((atuais) => atuais.filter((anexo) => anexo.id !== id));

    const limpar = () => {
        setAnexos([]);
        setAviso(null);
    };

    return { anexos, aviso, colarTexto, anexarArquivos, remover, limpar };
};
