import { useEffect, useRef, useState } from 'react';
import { chatAPI } from '../../services/ChatAPI';
import { conversasAPI } from '../../services/ConversasAPI';
import { resumirPergunta } from '../../utils/anexos';
import { avisar, pedirPermissao } from '../../utils/avisos';
import { getUltimaPergunta, marcarDesfeita } from '../../utils/conversas';
import { separarResposta } from '../../utils/respostaParser';
import { useTypewriter } from '../../utils/useTypewriter';
import { useAlteracoes } from './useAlteracoes';
import { useAnexos } from './useAnexos';
import { useAnotacao } from './useAnotacao';
import { useEdicaoPergunta } from './useEdicaoPergunta';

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
export const useChat = ({ projetoId, isEdicaoAutomatica, modelo, esforco, isAvisoLigado }) => {
    const [conversaId, setConversaId] = useState(null);
    const [mensagens, setMensagens] = useState([]);
    const [rascunho, setRascunho] = useState('');
    const [resposta, setResposta] = useState('');
    const [erro, setErro] = useState(null);
    const [isCarregando, setIsCarregando] = useState(false);
    const [atividade, setAtividade] = useState(null);
    const [envios, setEnvios] = useState(0);
    // Se a resposta na caixa consultou a internet: os scripts da pré-visualização dela só rodam com o clique.
    const [isComInternet, setIsComInternet] = useState(false);
    const abortRef = useRef(null);
    const anexos = useAnexos();
    const anotacao = useAnotacao();
    const alteracoes = useAlteracoes({ onDesfeita: (id) => setMensagens((atuais) => atuais.map(marcarDesfeita(id))) });
    const edicao = useEdicaoPergunta({ mensagens, isCarregando, setRascunho, limparAnexos: anexos.limpar });

    const { fala, sugestoes } = separarResposta(resposta);
    const { textoVisivel, isDigitando, mostrarTudo, mostrarSemDigitar } = useTypewriter(fala);

    useEffect(() => () => abortRef.current?.abort(), []);

    /**
     * Manda uma pergunta nova ou, com editarDesde, a nova versão da pergunta desse índice: ela e as respostas
     * seguintes são substituídas, e os anexos dela continuam os mesmos.
     */
    const enviar = async (texto, editarDesde = edicao.indice) => {
        const isEdicao = editarDesde !== null;
        // A prévia fica na mensagem para o histórico mostrar a imagem sem esperar o servidor.
        const anexosDaPergunta = isEdicao ? (mensagens[editarDesde]?.anexos ?? []) : anexos.anexos.map(({ id, dados, ...anexo }) => anexo);
        const pergunta = { texto: texto.trim(), anexos: anexosDaPergunta };
        const hasConteudo = pergunta.texto || pergunta.anexos.length;
        if (!hasConteudo || isCarregando) return;

        // O envio é um clique ou tecla: o único momento em que o navegador aceita pedir a permissão.
        if (isAvisoLigado) pedirPermissao();
        const abortController = new AbortController();
        abortRef.current = abortController;
        // Uma conversa nova pode ter começado enquanto esta resposta chegava.
        const isAtual = () => abortRef.current === abortController;
        let recebido = '';
        let acoes = [];
        let idDaConversa = conversaId;

        setMensagens((atuais) => [...(isEdicao ? atuais.slice(0, editarDesde) : atuais), { autor: 'voce', ...pergunta }]);
        edicao.encerrar();
        setRascunho('');
        anexos.limpar();
        anotacao.descartar();
        alteracoes.limpar();
        setResposta('');
        setIsComInternet(false);
        setErro(null);
        setIsCarregando(true);
        setAtividade(null);
        setEnvios((total) => total + 1);

        const response = await chatAPI.postMensagem({
            texto: pergunta.texto,
            anexos: isEdicao ? [] : anexos.anexos,
            conversaId,
            editarDesde,
            projetoId,
            isEdicaoAutomatica,
            modelo,
            esforco,
            signal: abortController.signal,
            onConversa: (id) => {
                idDaConversa = id;
                if (isAtual()) setConversaId(id);
            },
            onAnotacao: (sugerida) => { if (isAtual()) anotacao.receber({ texto: sugerida, projetoId }); },
            onAprovacao: (pedido) => {
                if (!isAtual()) return;
                alteracoes.receberPedido(pedido);
                if (isAvisoLigado) avisar({ titulo: 'A Yulow está esperando você', texto: 'Ela quer fazer algo no computador e precisa da sua aprovação.' });
            },
            onEdicao: (edicao) => { if (isAtual()) alteracoes.registrarAutomatica(edicao); },
            onResultado: (resultado) => { if (isAtual()) alteracoes.receberResultado(resultado); },
            onDecisao: (decisao) => { if (isAtual()) alteracoes.receberDecisao(decisao); },
            onAcoes: (lista) => { acoes = lista; },
            onInternet: () => { if (isAtual()) setIsComInternet(true); },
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
        if (isAvisoLigado) avisar({ titulo: response.success ? 'A Yulow terminou' : 'A Yulow parou com um erro', texto: response.success ? (falaFinal || 'Resposta pronta.') : response.message });
        await sincronizar(idDaConversa, isAtual);
    };

    // A lista da tela segue a do servidor, para o índice de uma pergunta editada ser o mesmo nos dois lados.
    const sincronizar = async (id, isAtual) => {
        if (!id) return;
        const response = await conversasAPI.getConversa(id);
        if (response.success && isAtual()) setMensagens(response.data.mensagens.map(paraExibicao));
    };

    const gerarDeNovo = () => {
        const indice = getUltimaPergunta(mensagens);
        if (indice < 0 || isCarregando) return;
        enviar(mensagens[indice].texto, indice);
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
        // Resposta salva antes de existir o registro conta como se tivesse consultado.
        setIsComInternet(ultima?.isUsouInternet !== false);
        mostrarSemDigitar();
        setRascunho('');
        edicao.encerrar();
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
        isComInternet,
        sugestoes: isCarregando || isDigitando ? [] : sugestoes,
        humor: getHumor({ isCarregando, isFalando: isDigitando, hasErro: Boolean(erro), hasRascunho: Boolean(rascunho || anexos.anexos.length) }),
        hasConversa: mensagens.length > 0,
        mostrarTudo,
        enviar,
        enviarSugestao: (texto) => enviar(texto, null),
        edicao: edicao.resumo,
        indiceUltimaPergunta: getUltimaPergunta(mensagens),
        iniciarEdicao: edicao.iniciar,
        cancelarEdicao: edicao.cancelar,
        gerarDeNovo,
        desfazer: (id) => alteracoes.desfazer(id, conversaId),
        parar,
        retomar: abrirConversa,
        novaConversa: () => abrirConversa(),
    };
};
