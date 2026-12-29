import CartaoAlteracao from '../CartaoAlteracao';
import Janela from '../Janela';
import TextoMarkdown from '../TextoMarkdown';
import AnexoHistorico from './AnexoHistorico';
import './style.css';

/** A conversa inteira. Cada pergunta pode ser editada, o que descarta as respostas depois dela. */
const HistoricoChat = ({ mensagens, erro, isDesfazerBloqueado, onDesfazer, onEditar, onFechar }) => (
    <Janela titulo="Histórico" className="historico" onFechar={onFechar}>
        <ol>
            {mensagens.map(({ autor, texto, anexos = [], acoes = [], isUsouInternet }, indice) => (
                <li key={indice} className={`historico__${autor}`}>
                    <strong>{autor === 'voce' ? 'Você' : 'Yulow'}</strong>
                    {autor === 'voce' && !isDesfazerBloqueado && (
                        <button type="button" className="historico__editar" onClick={() => onEditar(indice)}>Editar</button>
                    )}
                    {autor === 'voce' ? texto && <p>{texto}</p> : texto && <TextoMarkdown isComInternet={isUsouInternet !== false}>{texto}</TextoMarkdown>}
                    {anexos.map((anexo, posicao) => <AnexoHistorico key={posicao} anexo={anexo} />)}
                    {acoes.map((acao) => (
                        <CartaoAlteracao key={acao.id} alteracao={acao} onDesfazer={() => onDesfazer(acao.id)} isDesfazerBloqueado={isDesfazerBloqueado} />
                    ))}
                </li>
            ))}
        </ol>
        {erro && <p className="historico__erro" role="alert">{erro}</p>}
    </Janela>
);

export default HistoricoChat;
