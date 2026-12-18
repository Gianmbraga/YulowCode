import './style.css';

const OPCAO_NOVO = '__novo';

const SeletorProjeto = ({ projetos, ativo, erro, onEscolher, onNovo, onAbrirNotas }) => {
    const onChange = (event) => {
        const { value } = event.target;
        if (value === OPCAO_NOVO) return onNovo();
        onEscolher(value || null);
    };

    return (
        <div className="seletor-projeto">
            <select value={ativo?.id ?? ''} onChange={onChange} aria-label="Projeto">
                <option value="">Sem projeto</option>
                {projetos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
                <option value={OPCAO_NOVO}>+ Novo projeto</option>
            </select>
            {ativo && <button type="button" onClick={onAbrirNotas}>Notas</button>}
            {erro && <span className="seletor-projeto__erro" role="alert">{erro}</span>}
        </div>
    );
};

export default SeletorProjeto;
