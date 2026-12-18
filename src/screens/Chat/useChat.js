import { useEffect, useRef, useState } from 'react';
import { chatAPI } from '../../services/ChatAPI';
import { resumirPergunta } from '../../utils/anexos';
import { separarResposta } from '../../utils/respostaParser';
import { useTypewriter } from '../../utils/useTypewriter';
import { useAlteracoes } from './useAlteracoes';
import { useAnexos } from './useAnexos';
import { useAnotacao } from './useAnotacao';

const getHumor = ({ isCarregando, isFalando, hasErro, hasRascunho }) => {
    if (isFalando) return 'falando';
    if (isCarregando) return 'pensando';
    if (hasErro) return 'preocupada';
    if (hasRascunho) return 'atenta';
    return 'esperando';
};

// O servidor guarda a resposta crua, com as sugestões; o histórico mostra só a fala.
const paraExibicao = (mensagem) => (mensagem.autor === 'claude' ? { ...mensagem, texto: separarResposta(mensagem.texto).fala } : mensagem);

/**
 * projetoId é o projeto ativo: só vale para uma conversa nova, porque cada conversa fica no projeto em que nasceu.
 * isEdicaoAutomatica é a chave "Editar sem perguntar".
 */
export const useChat = ({ projetoId, isEdicaoAutomatica }) => {
    const [conversaId, setConversaId] = useState(null);
    const [mensagens, setMensagens] = useState([]);
    const [rascunho, setRascunho] = useState('');
    const [resposta, setResposta] = useState('');
    const [erro, setErro] = useState(null);
    const [isCarregando, setIsCarregando] = useState(false);
    const [atividade, setAtividade] = useState(null);
    const [envios, setEnvios] = useState(0);
    const abortRef = useRef(null);
    const anexos = useAnexos();
    const anotacao = useAnotacao();
    const alteracoes = useAlteracoes();

    const { fala, sugestoes } = separarResposta(resposta);
    const { textoVisivel, isDigitando, mostrarTudo, mostrarSemDigitar } = useTypewriter(fala);

    useEffect(() => () => abortRef.current?.abort(), []);

    const enviar = async (texto) => {
        // A prévia fica na mensagem para o histórico mostrar a imagem sem esperar o servidor.
        const pergunta = { texto: texto.trim(), anexos: anexos.anexos.map(({ id, dados, ...anexo }) => anexo) };
        const hasConteudo = pergunta.texto || pergunta.anexos.length;
        if (!hasConteudo || isCarregando) return;

        const abortController = new AbortController();
        abortRef.current = abortController;
        // Uma conversa nova pode ter começado enquanto esta resposta chegava.
        const isAtual = () => abortRef.current === abortController;
        let recebido = '';
        let acoes = [];

        setMensagens((atuais) => [...atuais, { autor: 'voce', ...pergunta }]);
        setRascunho('');
        anexos.limpar();
        anotacao.descartar();
        alteracoes.limpar();
        setResposta('');
        setErro(null);
        setIsCarregando(true);
        setAtividade(null);
        setEnvios((total) => total + 1);

        const response = await chatAPI.postMensagem({
            texto: pergunta.texto,
            anexos: anexos.anexos,
            conversaId,
            projetoId,
            isEdicaoAutomatica,
            signal: abortController.signal,
            onConversa: (id) => { if (isAtual()) setConversaId(id); },
            onAnotacao: (sugerida) => { if (isAtual()) anotacao.receber({ texto: sugerida, projetoId }); },
            onAprovacao: (pedido) => { if (isAtual()) alteracoes.receberPedido(pedido); },
            onEdicao: (edicao) => { if (isAtual()) alteracoes.registrarAutomatica(edicao); },
            onResultado: (resultado) => { if (isAtual()) alteracoes.receberResultado(resultado); },
            onDecisao: (decisao) => { if (isAtual()) alteracoes.receberDecisao(decisao); },
            onAcoes: (lista) => { acoes = lista; },
            onAtividade: setAtividade,
            onTexto: (pedaco) => {
                setAtividade(null);
                recebido += pedaco;
                setResposta(recebido);
            },
        });

        if (!isAtual()) return;

        const falaFinal = separarResposta(recebido).fala;
        // As ações vão junto da fala para o histórico mostrar o que ela fez no computador.
        if (falaFinal || acoes.length) setMensagens((atuais) => [...atuais, { autor: 'claude', texto: falaFinal, ...(acoes.length && { acoes }) }]);
        if (!response.success) setErro(response.message);
        setAtividade(null);
        setIsCarregando(false);
    };

    const parar = () => abortRef.current?.abort();

    /** Troca a tela para uma conversa salva, ou para uma em branco quando não recebe nada. */
    const abrirConversa = ({ id = null, mensagens: salvas = [] } = {}) => {
        parar();
        abortRef.current = null;
        const ultima = salvas.at(-1);
        setConversaId(id);
        setMensagens(salvas.map(paraExibicao));
        setResposta(ultima?.autor === 'claude' ? ultima.texto : '');
        mostrarSemDigitar();
        setRascunho('');
        anexos.limpar();
        anotacao.descartar();
        alteracoes.limpar();
        setErro(null);
        setAtividade(null);
        setIsCarregando(false);
    };

    const ultimaPergunta = mensagens.findLast(({ autor }) => autor === 'voce');

    return {
        conversaId,
        mensagens,
        rascunho,
        setRascunho,
        anexos,
        anotacao,
        alteracoes,
        erro,
        isCarregando,
        atividade,
        envios,
        pergunta: ultimaPergunta && resumirPergunta(ultimaPergunta),
        fala: textoVisivel,
        sugestoes: isCarregando || isDigitando ? [] : sugestoes,
        humor: getHumor({ isCarregando, isFalando: isDigitando, hasErro: Boolean(erro), hasRascunho: Boolean(rascunho || anexos.anexos.length) }),
        hasConversa: mensagens.length > 0,
        mostrarTudo,
        enviar,
        parar,
        retomar: abrirConversa,
        novaConversa: () => abrirConversa(),
    };
};
