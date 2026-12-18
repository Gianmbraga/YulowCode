import Janela from '../Janela';
import { agruparConversas } from '../../utils/conversas';
import ItemConversa from './ItemConversa';
import './style.css';

const getAviso = ({ isCarregando, erro, total }) => {
    if (erro) return erro;
    if (isCarregando && !total) return 'Carregando...';
    if (!total) return 'Nenhuma conversa salva ainda. Elas aparecem aqui depois da primeira resposta.';
    return null;
};

const ListaConversas = ({ conversas, projetos, conversaAtualId, isCarregando, erro, onEscolher, onMover, onApagar, onFechar }) => {
    const aviso = getAviso({ isCarregando, erro, total: conversas.length });
    const grupos = agruparConversas({ conversas, projetos });

    return (
        <Janela titulo="Conversas" className="conversas" onFechar={onFechar}>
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
