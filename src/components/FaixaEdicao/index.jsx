import './style.css';

/** Avisa, acima do campo, que a mensagem vai substituir uma pergunta já feita e as respostas depois dela. */
const FaixaEdicao = ({ pergunta, hasAnexos, hasAcoesDepois, onCancelar }) => (
    <aside className="faixa-edicao" aria-label="Editando uma pergunta">
        <p>
            <strong>Editando:</strong> <span className="faixa-edicao__pergunta" title={pergunta}>{pergunta}</span>
        </p>
        <p className="faixa-edicao__detalhe">
            As respostas depois dela serão substituídas.
            {hasAnexos && ' Os anexos da pergunta continuam.'}
            {hasAcoesDepois && ' O que a Yulow mudou nos arquivos depois dela continua no disco: use Desfazer no Histórico antes, se quiser voltar.'}
        </p>
        <button type="button" onClick={onCancelar}>Cancelar</button>
    </aside>
);

export default FaixaEdicao;
