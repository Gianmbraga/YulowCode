import Detalhes from './Detalhes';
import './style.css';

const getNome = (caminho) => caminho.split(/[\\/]/).pop();

const PEDIDOS = { documento: 'Yulow quer criar o documento', criar: 'Yulow quer criar', editar: 'Yulow quer alterar', apagar: 'Yulow quer mandar para a Lixeira', mover: 'Yulow quer mover', comando: 'Yulow quer rodar', servidor: 'Yulow quer iniciar o servidor' };
const FEITOS = { documento: 'Documento criado', criar: 'Criado', editar: 'Alterado', apagar: 'Na Lixeira', mover: 'Movido', parar: 'Servidor parado' };
const BOTOES = { documento: 'Criar', criar: 'Aplicar', editar: 'Aplicar', apagar: 'Mandar para a Lixeira', mover: 'Mover', comando: 'Rodar', servidor: 'Iniciar' };

const getFeito = ({ acao, resultado, isSubstituir }) => {
    if (acao === 'servidor') {
        if (!resultado) return 'Iniciando';
        return resultado.isFalhou || resultado.servidor?.estado === 'caiu' ? 'Não subiu' : 'Servidor iniciado';
    }
    if (acao === 'documento' && isSubstituir) return 'Documento substituído';
    if (acao !== 'comando') return FEITOS[acao];
    if (!resultado) return 'Rodando';
    return resultado.codigo === 0 && !resultado.motivoDoFim ? 'Rodou' : 'Falhou';
};

const TITULOS = {
    pendente: ({ acao, isSubstituir }) => (isSubstituir ? 'Yulow quer substituir o documento' : PEDIDOS[acao]),
    enviando: () => 'Enviando...',
    aplicada: (alteracao) => `${getFeito(alteracao)}${alteracao.isAutomatica ? ' sem perguntar' : ''}:`,
    recusada: () => 'Recusado:',
    desfeita: () => 'Desfeito:',
};

const MOTIVOS = {
    substituir: 'Esse arquivo já existe e será substituído. A formatação original (fontes, cores, logos) se perde, mas dá para desfazer depois.',
    internet: 'Ela consultou a internet nesta resposta, então confirme antes.',
    comando: 'Esse comando não está na lista dos que rodam sem perguntar.',
    build: 'Ela mudou um arquivo de configuração do build nesta resposta, então confirme antes de rodar.',
};

const getAlvo = ({ acao, caminho, destino, comando }) => {
    if (acao === 'comando' || acao === 'servidor' || acao === 'parar') return <code>{comando}</code>;
    if (acao === 'mover') return `${getNome(caminho)} → ${getNome(destino)}`;
    return getNome(caminho);
};

// O botão fica no resumo do cartão fechado: o clique não pode abrir ou fechar o cartão.
const BotaoDesfazer = ({ onDesfazer, isBloqueado }) => (
    <button
        type="button"
        className="alteracao__desfazer"
        disabled={isBloqueado}
        title={isBloqueado ? 'Espere a Yulow terminar a resposta' : 'Voltar como estava antes'}
        onClick={(event) => {
            event.preventDefault();
            onDesfazer();
        }}
    >
        Desfazer
    </button>
);

/**
 * Uma criação, edição, mudança de lugar, ida para a Lixeira ou comando. Pendente, só acontece com o clique.
 * Um comando aprovado fica aberto enquanto roda e mostra a saída quando termina.
 * Criações, edições e mudanças de lugar aplicadas podem ser desfeitas, quando onDesfazer vem.
 */
const CartaoAlteracao = ({ alteracao, onAplicar, onRecusar, onDesfazer, isDesfazerBloqueado = false }) => {
    const { estado, acao, caminho, inicio, motivo, resultado, isDesfazivel } = alteracao;
    const hasDesfazer = Boolean(onDesfazer) && isDesfazivel && estado === 'aplicada';
    const isPendente = estado === 'pendente' || estado === 'enviando';
    const isRodando = (acao === 'comando' || acao === 'servidor') && estado === 'aplicada' && !resultado;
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
                <summary>
                    {cabecalho}
                    {hasDesfazer && <BotaoDesfazer onDesfazer={onDesfazer} isBloqueado={isDesfazerBloqueado} />}
                </summary>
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
                        {alteracao.isSubstituir ? 'Substituir' : BOTOES[acao]}
                    </button>
                    <button type="button" onClick={onRecusar} disabled={estado === 'enviando'}>Recusar</button>
                </div>
            )}
        </aside>
    );
};

export default CartaoAlteracao;
