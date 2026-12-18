import { formatarLinhas, getEnderecoAnexo } from '../../utils/anexos';

const AnexoHistorico = ({ anexo }) => {
    const endereco = getEnderecoAnexo(anexo);

    if (anexo.tipo === 'imagem') {
        return endereco
            ? <a className="historico__imagem" href={endereco} target="_blank" rel="noreferrer"><img src={endereco} alt={anexo.nome} /></a>
            : <p className="historico__arquivo">{anexo.nome} · imagem</p>;
    }

    if (anexo.tipo === 'pdf') {
        return endereco
            ? <a className="historico__arquivo" href={endereco} target="_blank" rel="noreferrer">{anexo.nome} · PDF</a>
            : <p className="historico__arquivo">{anexo.nome} · PDF</p>;
    }

    return (
        <details className="historico__anexo">
            <summary>{anexo.nome} · {formatarLinhas(anexo.conteudo)}</summary>
            <pre>{anexo.conteudo}</pre>
        </details>
    );
};

export default AnexoHistorico;
