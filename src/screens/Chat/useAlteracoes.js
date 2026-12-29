import { useState } from 'react';
import { alteracoesAPI } from '../../services/AlteracoesAPI';
import { avaliarVerificacao } from '../../utils/verificacoes';

/**
 * O que a Yulow quer fazer no computador na resposta atual: criar, editar, mover, apagar ou rodar um comando.
 * estado: 'pendente' (esperando o clique), 'enviando', 'aplicada', 'recusada' ou 'desfeita'. As automáticas já chegam
 * aplicadas, só para mostrar o que mudou. Comandos ganham resultado quando terminam.
 * ultimaVerificacao é o último build ou teste que terminou, { id, isSucesso }, para a personagem reagir.
 */
export const useAlteracoes = ({ onDesfeita }) => {
    const [lista, setLista] = useState([]);
    const [erro, setErro] = useState(null);
    const [ultimaVerificacao, setUltimaVerificacao] = useState(null);

    const atualizar = (id, mudanca) => setLista((atuais) => atuais.map((item) => (item.id === id ? { ...item, ...mudanca } : item)));

    const receberPedido = (pedido) => setLista((atuais) => [...atuais, { ...pedido, estado: 'pendente' }]);

    const registrarAutomatica = (operacao) => setLista((atuais) => [...atuais, { ...operacao, estado: 'aplicada', isAutomatica: true }]);

    const receberResultado = ({ id, comando, ...resultado }) => {
        atualizar(id, { resultado });
        const isSucesso = avaliarVerificacao({ comando, ...resultado });
        if (isSucesso !== null) setUltimaVerificacao({ id, isSucesso });
    };

    // Vale também para a recusa sem clique, quando o tempo acaba ou a conversa é interrompida.
    const receberDecisao = ({ id, isAprovada }) => atualizar(id, { estado: isAprovada ? 'aplicada' : 'recusada' });

    const responder = async (id, isAceita) => {
        setErro(null);
        atualizar(id, { estado: 'enviando' });
        const response = await alteracoesAPI.postResposta(id, isAceita);
        if (!response.success) setErro(response.message);
        atualizar(id, { estado: isAceita && response.success ? 'aplicada' : 'recusada' });
    };

    // Serve também para os cartões do Histórico, que não estão na lista: onDesfeita atualiza as mensagens.
    const desfazer = async (id, conversaId) => {
        setErro(null);
        const response = await alteracoesAPI.postDesfazer(id, conversaId);
        if (!response.success) {
            setErro(response.message);
            return;
        }
        atualizar(id, { estado: 'desfeita' });
        onDesfeita(id);
    };

    const limpar = () => {
        setLista([]);
        setErro(null);
    };

    return { lista, erro, ultimaVerificacao, receberPedido, registrarAutomatica, receberResultado, receberDecisao, responder, desfazer, limpar };
};
