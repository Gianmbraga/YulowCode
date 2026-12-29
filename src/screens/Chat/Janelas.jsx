import HistoricoChat from '../../components/HistoricoChat';
import JanelaInstrucoes from '../../components/JanelaInstrucoes';
import JanelaProjeto from '../../components/JanelaProjeto';
import JanelaServidores from '../../components/JanelaServidores';
import ListaConversas from '../../components/ListaConversas';

/** As janelas que abrem por cima da tela do chat, cada uma ligada ao hook dela. */
const Janelas = ({ chat, conversas, projetos, instrucoes, servidores, isHistoricoAberto, onFecharHistorico }) => (
    <>
        {isHistoricoAberto && (
            <HistoricoChat
                mensagens={chat.mensagens}
                erro={chat.alteracoes.erro}
                isDesfazerBloqueado={chat.isCarregando}
                onDesfazer={chat.desfazer}
                onEditar={(indice) => {
                    chat.iniciarEdicao(indice);
                    onFecharHistorico();
                }}
                onFechar={onFecharHistorico}
            />
        )}
        {conversas.isAberta && (
            <ListaConversas
                conversas={conversas.conversas}
                total={conversas.total}
                projetos={projetos.projetos}
                conversaAtualId={chat.conversaId}
                busca={conversas.busca}
                isBuscaNasMensagens={conversas.isBuscaNasMensagens}
                isCarregando={conversas.isCarregando}
                erro={conversas.erro}
                onDigitarBusca={conversas.digitarBusca}
                onBuscarNasMensagens={conversas.buscarNasMensagens}
                onEscolher={conversas.escolher}
                onRenomear={conversas.renomear}
                onExportar={conversas.exportar}
                onMover={conversas.mover}
                onApagar={conversas.apagar}
                onFechar={conversas.fecharLista}
            />
        )}
        {instrucoes.isAberta && (
            <JanelaInstrucoes texto={instrucoes.texto} erro={instrucoes.erro} isSalvando={instrucoes.isSalvando} onSalvar={instrucoes.salvar} onFechar={instrucoes.fechar} />
        )}
        {projetos.edicao && (
            <JanelaProjeto
                projeto={projetos.edicao.projeto}
                erro={projetos.erro}
                isSalvando={projetos.isSalvando}
                onSalvar={projetos.salvar}
                onApagar={projetos.apagar}
                onFechar={projetos.fecharEdicao}
            />
        )}
        {servidores.isAberta && (
            <JanelaServidores
                servidores={servidores.servidores}
                escolhido={servidores.escolhido}
                log={servidores.log}
                erro={servidores.erro}
                onEscolher={servidores.escolher}
                onParar={servidores.parar}
                onFechar={servidores.fechar}
            />
        )}
    </>
);

export default Janelas;
