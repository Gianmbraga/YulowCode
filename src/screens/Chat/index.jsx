import { useRef, useState } from 'react';
import CaixaDialogo from '../../components/CaixaDialogo';
import CartaoAlteracao from '../../components/CartaoAlteracao';
import CartaoAnotacao from '../../components/CartaoAnotacao';
import HistoricoChat from '../../components/HistoricoChat';
import JanelaProjeto from '../../components/JanelaProjeto';
import ListaConversas from '../../components/ListaConversas';
import Personagem from '../../components/Personagem';
import PromptInput from '../../components/PromptInput';
import SeletorProjeto from '../../components/SeletorProjeto';
import Sugestoes from '../../components/Sugestoes';
import { usePulo } from '../../utils/usePulo';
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
    const chat = useChat({ projetoId: projetos.ativoId, isEdicaoAutomatica: edicaoAutomatica.isLigada });
    const retomar = (conversa) => {
        chat.retomar(conversa);
        projetos.definirAtivo(conversa.projetoId);
    };
    const conversas = useConversas({
        conversaAtualId: chat.conversaId,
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
                        onPular={chat.mostrarTudo}
                    />
                )}
                {chat.alteracoes.lista.length > 0 && (
                    <div className="chat__alteracoes">
                        {chat.alteracoes.lista.map((alteracao) => (
                            <CartaoAlteracao
                                key={alteracao.id}
                                alteracao={alteracao}
                                onAplicar={() => chat.alteracoes.responder(alteracao.id, true)}
                                onRecusar={() => chat.alteracoes.responder(alteracao.id, false)}
                            />
                        ))}
                        {chat.alteracoes.erro && <p className="chat__erro-alteracao" role="alert">{chat.alteracoes.erro}</p>}
                    </div>
                )}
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
                />
                <Sugestoes itens={sugestoes} onEscolher={chat.enviar} />
            </section>

            {isHistoricoAberto && <HistoricoChat mensagens={chat.mensagens} onFechar={() => setIsHistoricoAberto(false)} />}
            {conversas.isAberta && (
                <ListaConversas
                    conversas={conversas.conversas}
                    projetos={projetos.projetos}
                    conversaAtualId={chat.conversaId}
                    isCarregando={conversas.isCarregando}
                    erro={conversas.erro}
                    onEscolher={conversas.escolher}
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
