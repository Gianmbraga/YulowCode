import Detalhes from './Detalhes';
import './style.css';

const getNome = (caminho) => caminho.split(/[\\/]/).pop();

const PEDIDOS = { criar: 'Yulow quer criar', editar: 'Yulow quer alterar', apagar: 'Yulow quer mandar para a Lixeira', mover: 'Yulow quer mover', comando: 'Yulow quer rodar' };
const FEITOS = { criar: 'Criado', editar: 'Alterado', apagar: 'Na Lixeira', mover: 'Movido' };
const BOTOES = { criar: 'Aplicar', editar: 'Aplicar', apagar: 'Mandar para a Lixeira', mover: 'Mover', comando: 'Rodar' };

const getFeito = ({ acao, resultado }) => {
    if (acao !== 'comando') return FEITOS[acao];
    if (!resultado) return 'Rodando';
    return resultado.codigo === 0 && !resultado.motivoDoFim ? 'Rodou' : 'Falhou';
};

const TITULOS = {
    pendente: ({ acao }) => PEDIDOS[acao],
    enviando: () => 'Enviando...',
    aplicada: (alteracao) => `${getFeito(alteracao)}${alteracao.isAutomatica ? ' sem perguntar' : ''}:`,
    recusada: () => 'Recusado:',
};

const MOTIVOS = {
    internet: 'Ela consultou a internet nesta resposta, então confirme antes.',
    comando: 'Esse comando não está na lista dos que rodam sem perguntar.',
    build: 'Ela mudou um arquivo de configuração do build nesta resposta, então confirme antes de rodar.',
};

const getAlvo = ({ acao, caminho, destino, comando }) => {
    if (acao === 'comando') return <code>{comando}</code>;
    if (acao === 'mover') return `${getNome(caminho)} → ${getNome(destino)}`;
    return getNome(caminho);
};

/**
 * Uma criação, edição, mudança de lugar, ida para a Lixeira ou comando. Pendente, só acontece com o clique.
 * Um comando aprovado fica aberto enquanto roda e mostra a saída quando termina.
 */
const CartaoAlteracao = ({ alteracao, onAplicar, onRecusar }) => {
    const { estado, acao, caminho, inicio, motivo, resultado } = alteracao;
    const isPendente = estado === 'pendente' || estado === 'enviando';
    const isRodando = acao === 'comando' && estado === 'aplicada' && !resultado;
    const cabecalho = (
        <>
            <span className="alteracao__rotulo">{TITULOS[estado](alteracao)}</span>
            <strong className="alteracao__alvo" title={caminho}>{getAlvo(alteracao)}</strong>
            {inicio > 1 && <span className="alteracao__onde"> · linha {inicio}</span>}
        </>
    );

    if (!isPendente && !isRodando) {
        return (
            <details className={`alteracao alteracao--${estado}`}>
                <summary>{cabecalho}</summary>
                <Detalhes {...alteracao} />
            </details>
        );
    }

    return (
        <aside className={`alteracao ${isRodando ? 'alteracao--rodando' : ''}`} aria-label={isRodando ? 'Comando rodando' : 'Pedido esperando aprovação'}>
            <p>{cabecalho}</p>
            {MOTIVOS[motivo] && isPendente && <p className="alteracao__motivo">{MOTIVOS[motivo]}</p>}
            <Detalhes {...alteracao} />
            {isPendente && (
                <div className="alteracao__acoes">
                    <button type="button" className={`alteracao__aplicar ${acao === 'apagar' ? 'alteracao__aplicar--perigo' : ''}`} onClick={onAplicar} disabled={estado === 'enviando'}>
                        {BOTOES[acao]}
                    </button>
                    <button type="button" onClick={onRecusar} disabled={estado === 'enviando'}>Recusar</button>
                </div>
            )}
        </aside>
    );
};

export default CartaoAlteracao;
