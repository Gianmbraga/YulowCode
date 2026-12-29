import './style.css';

/** Os botões do topo da tela. Histórico e Nova conversa só aparecem com uma conversa aberta. */
const AcoesTopo = ({ isEdicaoAutomatica, hasConversa, onAlternarEdicao, onSobreVoce, onConversas, onHistorico, onNovaConversa }) => (
    <nav className="acoes-topo">
        <button
            type="button"
            className={`acoes-topo__chave ${isEdicaoAutomatica ? 'acoes-topo__chave--ligada' : ''}`}
            onClick={onAlternarEdicao}
            aria-pressed={isEdicaoAutomatica}
            title="Ligada, a Yulow cria e altera arquivos sem pedir confirmação, a não ser que tenha consultado a internet na resposta."
        >
            Editar sem perguntar
        </button>
        <button type="button" onClick={onSobreVoce} title="Instruções que a Yulow segue em todas as conversas">Sobre você</button>
        <button type="button" onClick={onConversas}>Conversas</button>
        {hasConversa && (
            <>
                <button type="button" onClick={onHistorico}>Histórico</button>
                <button type="button" onClick={onNovaConversa}>Nova conversa</button>
            </>
        )}
    </nav>
);

export default AcoesTopo;
