import { useState } from 'react';
import { formatarQuando } from '../../utils/data';

const ConfirmarApagar = ({ onApagar, onCancelar }) => (
    <span className="conversas__confirmar">
        Apagar?
        <button type="button" onClick={onApagar}>Sim</button>
        <button type="button" onClick={onCancelar}>Não</button>
    </span>
);

const EscolherDestino = ({ projetos, projetoId, onMover, onCancelar }) => (
    <span className="conversas__mover">
        <select
            autoFocus
            value={projetoId ?? ''}
            onChange={(event) => onMover(event.target.value || null)}
            onKeyDown={(event) => event.key === 'Escape' && onCancelar()}
            aria-label="Mover para o projeto"
        >
            <option value="">Avulsa</option>
            {projetos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
        </select>
        <button type="button" onClick={onCancelar}>Cancelar</button>
    </span>
);

/** Uma conversa da lista. Mover e apagar abrem no próprio item, sem outra janela. */
const ItemConversa = ({ conversa, projetos, isAtual, onEscolher, onMover, onApagar }) => {
    // 'normal' | 'mover' | 'apagar'
    const [modo, setModo] = useState('normal');
    const voltar = () => setModo('normal');

    const mover = (projetoId) => {
        voltar();
        if (projetoId !== conversa.projetoId) onMover(projetoId);
    };

    return (
        <li className={isAtual ? 'conversas__atual' : ''}>
            <button type="button" className="conversas__abrir" onClick={onEscolher}>
                <span className="conversas__titulo">{conversa.titulo}</span>
                <span className="conversas__quando">{formatarQuando(conversa.atualizadaEm)}</span>
            </button>
            {modo === 'apagar' && <ConfirmarApagar onApagar={onApagar} onCancelar={voltar} />}
            {modo === 'mover' && <EscolherDestino projetos={projetos} projetoId={conversa.projetoId} onMover={mover} onCancelar={voltar} />}
            {modo === 'normal' && (
                <span className="conversas__acoes">
                    <button type="button" className="conversas__acao" onClick={() => setModo('mover')} aria-label={`Mover "${conversa.titulo}" para outro projeto`} title="Mover para outro projeto">⇄</button>
                    <button type="button" className="conversas__acao conversas__acao--apagar" onClick={() => setModo('apagar')} aria-label={`Apagar "${conversa.titulo}"`} title="Apagar">×</button>
                </span>
            )}
        </li>
    );
};

export default ItemConversa;
