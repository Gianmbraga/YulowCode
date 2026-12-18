import './style.css';

/** Sugestão de anotação da Yulow. Nada é gravado sem o clique em Anotar. */
const CartaoAnotacao = ({ texto, nomeProjeto, estado, erro, onAnotar, onDescartar }) => {
    if (estado === 'anotada') {
        return <aside className="anotacao anotacao--anotada" role="status">Anotado nas notas de {nomeProjeto}.</aside>;
    }

    return (
        <aside className="anotacao" aria-label="Sugestão de anotação">
            <p>
                <span className="anotacao__rotulo">Anotar em {nomeProjeto}?</span>
                {texto}
            </p>
            {erro && <p className="anotacao__erro" role="alert">{erro}</p>}
            <div className="anotacao__acoes">
                <button type="button" className="anotacao__anotar" onClick={onAnotar} disabled={estado === 'salvando'}>Anotar</button>
                <button type="button" onClick={onDescartar}>Descartar</button>
            </div>
        </aside>
    );
};

export default CartaoAnotacao;
