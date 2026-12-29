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

const Renomear = ({ titulo, onSalvar, onCancelar }) => {
    const [texto, setTexto] = useState(titulo);
    const salvar = (event) => {
        event.preventDefault();
        if (texto.trim() === titulo) return onCancelar();
        onSalvar(texto);
    };

    return (
        <form className="conversas__renomear" onSubmit={salvar}>
            <input
                autoFocus
                value={texto}
                maxLength={100}
                onChange={(event) => setTexto(event.target.value)}
                onFocus={(event) => event.target.select()}
                // O Esc sairia da janela inteira; aqui ele só cancela a edição do título.
                onKeyDown={(event) => event.key === 'Escape' && (event.preventDefault(), onCancelar())}
                aria-label="Novo título da conversa"
            />
            <button type="submit">Salvar</button>
            <button type="button" onClick={onCancelar}>Cancelar</button>
        </form>
    );
};

/** Uma conversa da lista. Renomear, mover e apagar abrem no próprio item, sem outra janela. */
const ItemConversa = ({ conversa, projetos, isAtual, onEscolher, onRenomear, onExportar, onMover, onApagar }) => {
    // 'normal' | 'renomear' | 'mover' | 'apagar'
    const [modo, setModo] = useState('normal');
    const voltar = () => setModo('normal');

    const mover = (projetoId) => {
        voltar();
        if (projetoId !== conversa.projetoId) onMover(projetoId);
    };

    const renomear = async (titulo) => {
        if (await onRenomear(titulo)) voltar();
    };

    if (modo === 'renomear') {
        return (
            <li className={isAtual ? 'conversas__atual' : ''}>
                <Renomear titulo={conversa.titulo} onSalvar={renomear} onCancelar={voltar} />
            </li>
        );
    }

    return (
        <li className={isAtual ? 'conversas__atual' : ''}>
            <button type="button" className="conversas__abrir" onClick={onEscolher}>
                <span className="conversas__linha">
                    <span className="conversas__titulo">{conversa.titulo}</span>
                    <span className="conversas__quando">{formatarQuando(conversa.atualizadaEm)}</span>
                </span>
                {conversa.trecho && <span className="conversas__trecho">{conversa.trecho}</span>}
            </button>
            {modo === 'apagar' && <ConfirmarApagar onApagar={onApagar} onCancelar={voltar} />}
            {modo === 'mover' && <EscolherDestino projetos={projetos} projetoId={conversa.projetoId} onMover={mover} onCancelar={voltar} />}
            {modo === 'normal' && (
                <span className="conversas__acoes">
                    <button type="button" className="conversas__acao" onClick={() => setModo('renomear')} aria-label={`Renomear "${conversa.titulo}"`} title="Renomear">✎</button>
                    <button type="button" className="conversas__acao" onClick={onExportar} aria-label={`Exportar "${conversa.titulo}" em Markdown`} title="Exportar em .md">⤓</button>
                    <button type="button" className="conversas__acao" onClick={() => setModo('mover')} aria-label={`Mover "${conversa.titulo}" para outro projeto`} title="Mover para outro projeto">⇄</button>
                    <button type="button" className="conversas__acao conversas__acao--apagar" onClick={() => setModo('apagar')} aria-label={`Apagar "${conversa.titulo}"`} title="Apagar">×</button>
                </span>
            )}
        </li>
    );
};

export default ItemConversa;
