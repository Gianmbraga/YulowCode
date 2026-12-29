import Janela from '../Janela';
import { agruparConversas } from '../../utils/conversas';
import ItemConversa from './ItemConversa';
import './style.css';

const getAviso = ({ isCarregando, erro, total, achadas, busca, isBuscaNasMensagens }) => {
    if (erro) return erro;
    if (isCarregando) return isBuscaNasMensagens || busca ? 'Procurando...' : 'Carregando...';
    if (!total) return 'Nenhuma conversa salva ainda. Elas aparecem aqui depois da primeira resposta.';
    if (isBuscaNasMensagens && !achadas) return 'Nenhuma conversa fala disso.';
    if (busca.trim() && !achadas) return 'Nenhum título tem isso. Aperte Enter para procurar dentro das mensagens.';
    return null;
};

const Busca = ({ busca, isBuscaNasMensagens, onDigitar, onBuscarNasMensagens }) => (
    <form className="conversas__busca" role="search" onSubmit={(event) => { event.preventDefault(); onBuscarNasMensagens(); }}>
        <input
            type="search"
            value={busca}
            onChange={(event) => onDigitar(event.target.value)}
            placeholder="Buscar conversas"
            aria-label="Buscar conversas"
        />
        <span className="conversas__dica">{isBuscaNasMensagens ? 'Resultado dentro das mensagens' : busca.trim() && 'Enter procura dentro das mensagens'}</span>
    </form>
);

const ListaConversas = ({ conversas, total, projetos, conversaAtualId, busca, isBuscaNasMensagens, isCarregando, erro, onDigitarBusca, onBuscarNasMensagens, onEscolher, onRenomear, onExportar, onMover, onApagar, onFechar }) => {
    const aviso = getAviso({ isCarregando, erro, total, achadas: conversas.length, busca, isBuscaNasMensagens });
    const grupos = agruparConversas({ conversas, projetos });

    return (
        <Janela titulo="Conversas" className="conversas" onFechar={onFechar}>
            {total > 0 && <Busca busca={busca} isBuscaNasMensagens={isBuscaNasMensagens} onDigitar={onDigitarBusca} onBuscarNasMensagens={onBuscarNasMensagens} />}
            {aviso && <p className="conversas__aviso" role={erro ? 'alert' : 'status'}>{aviso}</p>}
            {grupos.map((grupo) => (
                <section key={grupo.id ?? 'avulsas'}>
                    {grupos.length > 1 && <h3>{grupo.nome}</h3>}
                    <ul>
                        {grupo.conversas.map((conversa) => (
                            <ItemConversa
                                key={conversa.id}
                                conversa={conversa}
                                projetos={projetos}
                                isAtual={conversa.id === conversaAtualId}
                                onEscolher={() => onEscolher(conversa.id)}
                                onRenomear={(titulo) => onRenomear(conversa.id, titulo)}
                                onExportar={() => onExportar(conversa.id)}
                                onMover={(projetoId) => onMover(conversa.id, projetoId)}
                                onApagar={() => onApagar(conversa.id)}
                            />
                        ))}
                    </ul>
                </section>
            ))}
        </Janela>
    );
};

export default ListaConversas;
