import { useRef, useState } from 'react';
import CaixaDialogo from '../../components/CaixaDialogo';
import BarraAjustes from '../../components/BarraAjustes';
import CartaoAnotacao from '../../components/CartaoAnotacao';
import FaixaEdicao from '../../components/FaixaEdicao';
import HistoricoChat from '../../components/HistoricoChat';
import JanelaProjeto from '../../components/JanelaProjeto';
import ListaAlteracoes from '../../components/ListaAlteracoes';
import ListaConversas from '../../components/ListaConversas';
import Personagem from '../../components/Personagem';
import PromptInput from '../../components/PromptInput';
import SeletorProjeto from '../../components/SeletorProjeto';
import Sugestoes from '../../components/Sugestoes';
import { usePulo } from '../../utils/usePulo';
import { useAjustes } from './useAjustes';
import { useChat } from './useChat';
import { useConversas } from './useConversas';
import { useEdicaoAutomatica } from './useEdicaoAutomatica';
import { useProjetos } from './useProjetos';
import './style.css';

const SUGESTOES_INICIAIS = ['Quero começar um projeto novo', 'Me ajuda a organizar uma ideia', 'Me explica um conceito de código'];

const Chat = () => {
    // Trocar de projeto com uma conversa aberta começa outra, porque cada conversa pertence a um projeto só.
    const projetos = useProjetos({ onTrocar: () => chat.hasConversa && chat.novaConversa() });
    const edicaoAutomatica = useEdicaoAutomatica();
    const ajustes = useAjustes();
    const chat = useChat({
        projetoId: projetos.ativoId,
        isEdicaoAutomatica: edicaoAutomatica.isLigada,
        modelo: ajustes.modelo,
        esforco: ajustes.esforco,
        isAvisoLigado: ajustes.isAvisoLigado,
    });
    const retomar = (conversa) => {
        chat.retomar(conversa);
        projetos.definirAtivo(conversa.projetoId);
    };
    const conversas = useConversas({
        conversaAtualId: chat.conversaId,
        projetos: projetos.projetos,
        onRetomar: retomar,
        onMoverAtual: projetos.definirAtivo,
        onApagarAtual: chat.novaConversa,
    });
    const [isHistoricoAberto, setIsHistoricoAberto] = useState(false);
    const sugestoes = chat.hasConversa ? chat.sugestoes : SUGESTOES_INICIAIS;
    const { sugestao } = chat.anotacao;
    const puloRef = useRef(null);
    const bordaRef = useRef(null);
    const fasePulo = usePulo({ ref: puloRef, recorteRef: bordaRef, chave: chat.hasConversa });

    return (
        <main className={`chat ${chat.hasConversa ? 'chat--conversa' : ''} ${fasePulo ? 'chat--pulando' : ''}`}>
            <header className="chat__topo">
                <div className="chat__marca">
                    <h1 className="chat__logo">Yulow<span>Code</span></h1>
                    <SeletorProjeto
                        projetos={projetos.projetos}
                        ativo={projetos.ativo}
                        erro={projetos.edicao ? null : projetos.erro}
                        onEscolher={projetos.escolher}
                        onNovo={projetos.abrirNovo}
                        onAbrirNotas={projetos.abrirAtivo}
                    />
                </div>
                <nav className="chat__acoes">
                    <button
                        type="button"
                        className={`chat__chave ${edicaoAutomatica.isLigada ? 'chat__chave--ligada' : ''}`}
                        onClick={edicaoAutomatica.alternar}
                        aria-pressed={edicaoAutomatica.isLigada}
                        title="Ligada, a Yulow cria e altera arquivos sem pedir confirmação, a não ser que tenha consultado a internet na resposta."
                    >
                        Editar sem perguntar
                    </button>
                    <button type="button" onClick={conversas.abrirLista}>Conversas</button>
                    {chat.hasConversa && (
                        <>
                            <button type="button" onClick={() => setIsHistoricoAberto(true)}>Histórico</button>
                            <button type="button" onClick={chat.novaConversa}>Nova conversa</button>
                        </>
                    )}
                </nav>
            </header>

            <section className="chat__centro">
                <div ref={bordaRef} className="chat__personagem">
                    <div ref={puloRef} className="chat__pulo"><Personagem humorDoChat={chat.humor} fasePulo={fasePulo} /></div>
                </div>
                {chat.hasConversa && (
                    <CaixaDialogo
                        pergunta={chat.pergunta}
                        fala={chat.fala}
                        erro={chat.erro}
                        atividade={chat.atividade}
                        isPensando={chat.humor === 'pensando'}
                        isFalando={chat.humor === 'falando'}
                        isComInternet={chat.isComInternet}
                        onPular={chat.mostrarTudo}
                        onEditar={chat.isCarregando || chat.edicao ? undefined : () => chat.iniciarEdicao(chat.indiceUltimaPergunta)}
                        onGerarDeNovo={chat.isCarregando || chat.edicao ? undefined : chat.gerarDeNovo}
                    />
                )}
                <ListaAlteracoes
                    lista={chat.alteracoes.lista}
                    erro={chat.alteracoes.erro}
                    isDesfazerBloqueado={chat.isCarregando}
                    onResponder={chat.alteracoes.responder}
                    onDesfazer={chat.desfazer}
                />
                {sugestao && (
                    <CartaoAnotacao
                        texto={sugestao.texto}
                        nomeProjeto={projetos.ativo?.nome ?? 'projeto'}
                        estado={sugestao.estado}
                        erro={sugestao.erro}
                        onAnotar={chat.anotacao.anotar}
                        onDescartar={chat.anotacao.descartar}
                    />
                )}
                {chat.edicao && (
                    <FaixaEdicao
                        pergunta={chat.edicao.pergunta}
                        hasAnexos={chat.edicao.hasAnexos}
                        hasAcoesDepois={chat.edicao.hasAcoesDepois}
                        onCancelar={chat.cancelarEdicao}
                    />
                )}
                <PromptInput
                    valor={chat.rascunho}
                    placeholder={chat.hasConversa ? 'Digite e aperte Enter' : 'No que a gente vai trabalhar hoje?'}
                    onChange={chat.setRascunho}
                    onEnviar={() => chat.enviar(chat.rascunho)}
                    onParar={chat.parar}
                    isCarregando={chat.isCarregando}
                    envios={chat.envios}
                    anexos={chat.anexos.anexos}
                    aviso={chat.anexos.aviso}
                    onColarTexto={chat.anexos.colarTexto}
                    onAnexarArquivos={chat.anexos.anexarArquivos}
                    onRemoverAnexo={chat.anexos.remover}
                    isAnexoDesligado={Boolean(chat.edicao)}
                />
                <BarraAjustes
                    modelos={ajustes.modelos}
                    modelo={ajustes.modelo}
                    esforco={ajustes.esforco}
                    esforcos={ajustes.esforcos}
                    isAvisoLigado={ajustes.isAvisoLigado}
                    onModelo={ajustes.escolherModelo}
                    onEsforco={ajustes.escolherEsforco}
                    onAviso={ajustes.alternarAviso}
                />
                <Sugestoes itens={sugestoes} onEscolher={chat.enviarSugestao} />
            </section>

            {isHistoricoAberto && (
                <HistoricoChat
                    mensagens={chat.mensagens}
                    erro={chat.alteracoes.erro}
                    isDesfazerBloqueado={chat.isCarregando}
                    onDesfazer={chat.desfazer}
                    onEditar={(indice) => {
                        chat.iniciarEdicao(indice);
                        setIsHistoricoAberto(false);
                    }}
                    onFechar={() => setIsHistoricoAberto(false)}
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
        </main>
    );
};

export default Chat;
