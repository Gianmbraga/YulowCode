const CLASSES_DA_LINHA = { '+': 'mais', '-': 'menos', ' ': 'igual' };

const Diferenca = ({ linhas }) => (
    <pre className="alteracao__diferenca">
        {linhas.map(({ tipo, texto }, indice) => (
            <span key={indice} className={`alteracao__linha alteracao__linha--${CLASSES_DA_LINHA[tipo]}`}>
                {`${tipo} ${texto}\n`}
            </span>
        ))}
    </pre>
);

const Caminho = ({ children }) => <p className="alteracao__caminho">{children}</p>;

const getTamanhoDaPasta = (itens) => (itens === 1 ? 'pasta com 1 item' : `pasta com ${itens} itens`);

const FINS = {
    tempo: 'Passou de 10 minutos e foi interrompido.',
    interrompido: 'Interrompido.',
};

const Resultado = ({ resultado }) => {
    if (!resultado) return <p className="alteracao__rodando">Rodando...</p>;
    const { codigo, saida, motivoDoFim } = resultado;
    return (
        <>
            {motivoDoFim && <p className="alteracao__motivo">{FINS[motivoDoFim]}</p>}
            {!motivoDoFim && codigo !== 0 && <p className="alteracao__motivo">Terminou com erro (código {codigo}).</p>}
            <pre className="alteracao__saida">{saida || '(sem saída)'}</pre>
        </>
    );
};

const DETALHES = {
    criar: ({ caminho, linhas }) => (<><Caminho>{caminho}</Caminho><Diferenca linhas={linhas} /></>),
    editar: ({ caminho, linhas }) => (<><Caminho>{caminho}</Caminho><Diferenca linhas={linhas} /></>),
    apagar: ({ caminho, isPasta, itens }) => (
        <>
            <Caminho>{caminho}</Caminho>
            <p className="alteracao__info">{isPasta ? getTamanhoDaPasta(itens) : 'arquivo'} · vai para a Lixeira, dá para restaurar</p>
        </>
    ),
    mover: ({ caminho, destino }) => (
        <>
            <Caminho>de {caminho}</Caminho>
            <Caminho>para {destino}</Caminho>
        </>
    ),
    comando: ({ comando, caminho, node, estado, resultado }) => (
        <>
            <pre className="alteracao__comando">{comando}</pre>
            <Caminho>em {caminho}{node ? ` · Node ${node}` : ''}</Caminho>
            {estado === 'aplicada' && <Resultado resultado={resultado} />}
        </>
    ),
};

/** O corpo do cartão, conforme o que a Yulow quer fazer. */
const Detalhes = (alteracao) => DETALHES[alteracao.acao](alteracao);

export default Detalhes;
