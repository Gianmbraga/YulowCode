import { useState } from 'react';
import { getTamanhoNoEnvio, lerArquivo, TAMANHO_MAXIMO_ENVIO, TAMANHO_MAXIMO_TEXTO } from '../../utils/anexos';

const getTamanhoTotal = (anexos) => anexos.reduce((total, anexo) => total + getTamanhoNoEnvio(anexo), 0);

const criarAnexo = (anexo) => ({ id: crypto.randomUUID(), ...anexo });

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
        setAviso(null);
        const lidos = await Promise.all([...arquivos].map(lerArquivo));
        const erro = lidos.find(({ erro }) => erro)?.erro;
        // Os arquivos bons entram mesmo quando algum é recusado.
        if (erro) setAviso(erro);
        incluir(lidos.filter(({ anexo }) => anexo).map(({ anexo }) => anexo));
    };

    const remover = (id) => setAnexos((atuais) => atuais.filter((anexo) => anexo.id !== id));

    const limpar = () => {
        setAnexos([]);
        setAviso(null);
    };

    return { anexos, aviso, colarTexto, anexarArquivos, remover, limpar };
};
