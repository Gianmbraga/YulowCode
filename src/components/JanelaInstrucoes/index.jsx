import { useState } from 'react';
import Janela from '../Janela';
import './style.css';

const TAMANHO_MAXIMO = 10_000;
const EXEMPLO = 'Ex.: Trabalho com React e .NET. Prefiro respostas curtas, código com nomes em português e sem bibliotecas novas sem perguntar antes.';

/** Edita as instruções que a Yulow segue em todas as conversas, de qualquer projeto. Sem texto, mostra só o erro. */
const JanelaInstrucoes = ({ texto, erro, isSalvando, onSalvar, onFechar }) => {
    if (texto === null) {
        return (
            <Janela titulo="Sobre você" className="instrucoes" onFechar={onFechar}>
                <p className="instrucoes__erro instrucoes__falha" role="alert">{erro ?? 'Não consegui abrir as instruções.'}</p>
            </Janela>
        );
    }
    return <Formulario texto={texto} erro={erro} isSalvando={isSalvando} onSalvar={onSalvar} onFechar={onFechar} />;
};

const Formulario = ({ texto, erro, isSalvando, onSalvar, onFechar }) => {
    const [rascunho, setRascunho] = useState(texto);
    const isIgual = rascunho === texto;

    const onSubmit = (event) => {
        event.preventDefault();
        onSalvar(rascunho);
    };

    return (
        <Janela titulo="Sobre você" className="instrucoes" onFechar={onFechar}>
            <form onSubmit={onSubmit}>
                <p className="instrucoes__dica">
                    A Yulow segue isto em todas as conversas, de qualquer projeto: quem você é, como prefere as respostas, a stack que usa.
                    Só você escreve aqui; ela não sugere nem altera.
                </p>
                <textarea
                    value={rascunho}
                    onChange={(event) => setRascunho(event.target.value)}
                    maxLength={TAMANHO_MAXIMO}
                    rows={12}
                    placeholder={EXEMPLO}
                    aria-label="Instruções para todas as conversas"
                    autoFocus
                />
                <p className="instrucoes__arquivo">
                    <span>Salvo em <code>dados/instrucoes.md</code>, que também abre no VS Code. Vale a partir da próxima mensagem.</span>
                    <span className="instrucoes__contador">{rascunho.length.toLocaleString('pt-BR')} / {TAMANHO_MAXIMO.toLocaleString('pt-BR')}</span>
                </p>
                {erro && <p className="instrucoes__erro" role="alert">{erro}</p>}
                <footer>
                    <button type="button" onClick={onFechar}>Cancelar</button>
                    <button type="submit" className="instrucoes__salvar" disabled={isSalvando || isIgual}>{isSalvando ? 'Salvando...' : 'Salvar'}</button>
                </footer>
            </form>
        </Janela>
    );
};

export default JanelaInstrucoes;
