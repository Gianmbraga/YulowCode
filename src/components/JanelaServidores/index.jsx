import { useEffect, useRef } from 'react';
import Janela from '../Janela';
import './style.css';

const ESTADOS = { rodando: 'Rodando', parado: 'Parado', caiu: 'Caiu' };

const getPasta = (pasta) => pasta.split(/[\\/]/).filter(Boolean).slice(-2).join('\\');

const Item = ({ servidor, isEscolhido, onEscolher, onParar }) => {
    const { comando, pasta, node, endereco, estado, codigo } = servidor;
    return (
        <li className={`servidores__item ${isEscolhido ? 'servidores__item--escolhido' : ''}`}>
            <button type="button" className="servidores__resumo" onClick={onEscolher} title={pasta}>
                <span className={`servidores__estado servidores__estado--${estado}`}>
                    {ESTADOS[estado]}{estado === 'caiu' ? ` (código ${codigo})` : ''}
                </span>
                <code>{comando}</code>
                <span className="servidores__pasta">em {getPasta(pasta)}{node ? ` · Node ${node}` : ''}</span>
            </button>
            {endereco && estado === 'rodando' && <a href={endereco} target="_blank" rel="noopener noreferrer">{endereco}</a>}
            {estado === 'rodando' && <button type="button" className="servidores__parar" onClick={onParar}>Parar</button>}
        </li>
    );
};

// Segue o fim do log, como um terminal, a cada atualização.
const LogAoVivo = ({ texto }) => {
    const ref = useRef(null);
    useEffect(() => { ref.current.scrollTop = ref.current.scrollHeight; }, [texto]);
    return <pre ref={ref} className="servidores__log" aria-label="Log do servidor">{texto || '(log vazio)'}</pre>;
};

/** Os servidores de desenvolvimento que a Yulow subiu: o endereço, o log ao vivo do escolhido e o botão Parar. */
const JanelaServidores = ({ servidores, escolhido, log, erro, onEscolher, onParar, onFechar }) => (
    <Janela titulo="Servidores" className="servidores" onFechar={onFechar}>
        <div className="servidores__corpo">
            {servidores.length === 0 && <p className="servidores__vazio">Nenhum servidor rodando. Peça para a Yulow subir um, como "roda o npm run dev do projeto X".</p>}
            {servidores.length > 0 && (
                <ul className="servidores__lista">
                    {servidores.map((servidor) => (
                        <Item
                            key={servidor.id}
                            servidor={servidor}
                            isEscolhido={servidor.id === escolhido?.id}
                            onEscolher={() => onEscolher(servidor.id)}
                            onParar={() => onParar(servidor.id)}
                        />
                    ))}
                </ul>
            )}
            {erro && <p className="servidores__erro">{erro}</p>}
            {escolhido && <LogAoVivo texto={log} />}
            <p className="servidores__dica">Eles continuam rodando depois da resposta e param quando o YulowCode fecha.</p>
        </div>
    </Janela>
);

export default JanelaServidores;
