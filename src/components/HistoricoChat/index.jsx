import CartaoAlteracao from '../CartaoAlteracao';
import Janela from '../Janela';
import TextoMarkdown from '../TextoMarkdown';
import AnexoHistorico from './AnexoHistorico';
import './style.css';

const HistoricoChat = ({ mensagens, onFechar }) => (
    <Janela titulo="Histórico" className="historico" onFechar={onFechar}>
        <ol>
            {mensagens.map(({ autor, texto, anexos = [], acoes = [] }, indice) => (
                <li key={indice} className={`historico__${autor}`}>
                    <strong>{autor === 'voce' ? 'Você' : 'Yulow'}</strong>
                    {autor === 'voce' ? texto && <p>{texto}</p> : texto && <TextoMarkdown>{texto}</TextoMarkdown>}
                    {anexos.map((anexo, posicao) => <AnexoHistorico key={posicao} anexo={anexo} />)}
                    {acoes.map((acao) => <CartaoAlteracao key={acao.id} alteracao={acao} />)}
                </li>
            ))}
        </ol>
    </Janela>
);

export default HistoricoChat;
