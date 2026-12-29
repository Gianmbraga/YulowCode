import CartaoAlteracao from '../CartaoAlteracao';
import './style.css';

/** Os cartões das ações no computador desta resposta, com o erro de aprovar ou desfazer embaixo. */
const ListaAlteracoes = ({ lista, erro, isDesfazerBloqueado, onResponder, onDesfazer }) => {
    if (!lista.length) return null;
    return (
        <div className="alteracoes">
            {lista.map((alteracao) => (
                <CartaoAlteracao
                    key={alteracao.id}
                    alteracao={alteracao}
                    onAplicar={() => onResponder(alteracao.id, true)}
                    onRecusar={() => onResponder(alteracao.id, false)}
                    onDesfazer={() => onDesfazer(alteracao.id)}
                    isDesfazerBloqueado={isDesfazerBloqueado}
                />
            ))}
            {erro && <p className="alteracoes__erro" role="alert">{erro}</p>}
        </div>
    );
};

export default ListaAlteracoes;
