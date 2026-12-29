import { prepararParaEnvio } from '../../utils/anexos';
import { postStream } from '../BaseAPI';

export const chatAPI = {
    postMensagem: async ({ texto, anexos, conversaId, editarDesde = null, projetoId, isEdicaoAutomatica, modelo, esforco, signal, onConversa, onAtividade, onTexto, onAnotacao, onAprovacao, onEdicao, onResultado, onDecisao, onAcoes, onInternet }) => {
        let erro = null;

        const onEvento = (evento) => {
            if (evento.tipo === 'conversa') onConversa(evento.id);
            if (evento.tipo === 'atividade') onAtividade(evento.texto);
            if (evento.tipo === 'texto') onTexto(evento.texto);
            if (evento.tipo === 'anotacao') onAnotacao(evento.texto);
            if (evento.tipo === 'aprovacao') onAprovacao(evento);
            if (evento.tipo === 'edicao') onEdicao(evento);
            if (evento.tipo === 'resultado') onResultado(evento);
            if (evento.tipo === 'decisao') onDecisao(evento);
            if (evento.tipo === 'acoes') onAcoes(evento.acoes);
            if (evento.tipo === 'internet') onInternet();
            if (evento.tipo === 'erro') erro = evento.mensagem;
        };

        const pedido = { texto, anexos: anexos.map(prepararParaEnvio), conversaId, editarDesde, projetoId, isEdicaoAutomatica, modelo, esforco };
        const response = await postStream('/chat', pedido, { onEvento, signal });
        return erro ? { success: false, data: null, message: erro } : response;
    },
};
