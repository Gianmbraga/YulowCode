import { useState } from 'react';
import Janela from '../Janela';
import './style.css';

const Apagar = ({ isConfirmando, isSalvando, onPedir, onConfirmar, onCancelar }) => {
    if (!isConfirmando) return <button type="button" className="projeto__apagar" onClick={onPedir}>Apagar projeto</button>;
    return (
        <span className="projeto__confirmar">
            Apagar o projeto e as notas? As conversas continuam, como avulsas.
            <button type="button" className="projeto__apagar" onClick={onConfirmar} disabled={isSalvando}>Apagar</button>
            <button type="button" onClick={onCancelar}>Cancelar</button>
        </span>
    );
};

/** Cria um projeto (sem projeto recebido) ou edita nome e notas de um existente. */
const JanelaProjeto = ({ projeto, erro, isSalvando, onSalvar, onApagar, onFechar }) => {
    const [nome, setNome] = useState(projeto?.nome ?? '');
    const [notas, setNotas] = useState(projeto?.notas ?? '');
    const [isConfirmandoApagar, setIsConfirmandoApagar] = useState(false);
    const isNovo = !projeto;

    const onSubmit = (event) => {
        event.preventDefault();
        onSalvar({ nome: nome.trim(), notas });
    };

    return (
        <Janela titulo={isNovo ? 'Novo projeto' : projeto.nome} className="projeto" onFechar={onFechar}>
            <form onSubmit={onSubmit}>
                <label>
                    Nome
                    <input value={nome} onChange={(event) => setNome(event.target.value)} maxLength={60} required autoFocus={isNovo} />
                </label>
                <label>
                    Notas
                    <textarea
                        value={notas}
                        onChange={(event) => setNotas(event.target.value)}
                        rows={12}
                        placeholder="Stack, decisões, preferências... A Yulow lê isso em toda conversa do projeto."
                    />
                </label>
                {!isNovo && <p className="projeto__arquivo">Salvo em <code>dados/projetos/{projeto.arquivo}</code>. Dá para abrir e editar no VS Code também.</p>}
                {erro && <p className="projeto__erro" role="alert">{erro}</p>}
                <footer>
                    {!isNovo && (
                        <Apagar
                            isConfirmando={isConfirmandoApagar}
                            isSalvando={isSalvando}
                            onPedir={() => setIsConfirmandoApagar(true)}
                            onConfirmar={onApagar}
                            onCancelar={() => setIsConfirmandoApagar(false)}
                        />
                    )}
                    <button type="submit" className="projeto__salvar" disabled={isSalvando || !nome.trim()}>{isSalvando ? 'Salvando...' : 'Salvar'}</button>
                </footer>
            </form>
        </Janela>
    );
};

export default JanelaProjeto;
