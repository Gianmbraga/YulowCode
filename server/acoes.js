const MAXIMO_LINHAS_NA_BUSCA = 40;
const SAIDA_NA_BUSCA = 1500;

/**
 * Junta o que a Yulow fez no computador durante uma resposta, a partir dos eventos que vão para a tela:
 * pedidos, decisões, ações sem perguntar e resultados de comandos. É o que fica salvo na conversa.
 */
export const criarRegistroDeAcoes = () => {
    const acoes = new Map();
    const atualizar = (id, mudanca) => acoes.has(id) && acoes.set(id, { ...acoes.get(id), ...mudanca });

    const registrar = ({ tipo, id, ...dados }) => {
        if (tipo === 'aprovacao') acoes.set(id, { id, ...dados, estado: 'pendente' });
        if (tipo === 'edicao') acoes.set(id, { id, ...dados, estado: 'aplicada', isAutomatica: true });
        if (tipo === 'decisao') atualizar(id, { estado: dados.isAprovada ? 'aplicada' : 'recusada' });
        if (tipo === 'resultado') atualizar(id, { resultado: dados });
    };

    // Um pedido sem resposta quando a conversa acabou não aconteceu.
    const getAcoes = () => [...acoes.values()].map((acao) => (acao.estado === 'pendente' ? { ...acao, estado: 'recusada' } : acao));

    return { registrar, getAcoes };
};

const descreverResultado = (resultado) => {
    if (!resultado) return 'sem resultado';
    if (resultado.motivoDoFim === 'tempo') return 'interrompido por tempo';
    if (resultado.motivoDoFim === 'interrompido') return 'interrompido pelo usuário';
    return resultado.codigo === 0 ? 'terminou sem erro' : `terminou com erro (código ${resultado.codigo})`;
};

const RESUMOS = {
    criar: ({ caminho }) => `criou ${caminho}`,
    documento: ({ caminho, formato, isSubstituir }) => `${isSubstituir ? 'substituiu' : 'criou'} o ${formato} ${caminho}`,
    editar: ({ caminho, inicio }) => `alterou ${caminho} a partir da linha ${inicio}`,
    apagar: ({ caminho }) => `mandou para a Lixeira ${caminho}`,
    mover: ({ caminho, destino }) => `moveu ${caminho} para ${destino}`,
    comando: ({ comando, caminho, node, resultado }) => `rodou \`${comando}\` em ${caminho}${node ? ` com Node ${node}` : ''}: ${descreverResultado(resultado)}`,
    servidor: ({ comando, caminho, node, resultado }) => `iniciou o servidor \`${comando}\` em ${caminho}${node ? ` com Node ${node}` : ''}${resultado?.servidor?.endereco ? `, em ${resultado.servidor.endereco}` : ''}${resultado?.isFalhou ? ': não subiu' : ''}`,
    parar: ({ comando, caminho }) => `parou o servidor \`${comando}\` em ${caminho}`,
};

const getResumo = (acao) => {
    const resumo = RESUMOS[acao.acao]?.(acao) ?? acao.acao;
    if (acao.estado === 'recusada') return `[recusado pelo usuário: ${resumo.replace(/^rodou/, 'rodar').replace(/^iniciou/, 'iniciar')}]`;
    return `[${resumo}${acao.isAutomatica ? ', sem perguntar' : ''}]`;
};

const getLinhasMudadas = (linhas = []) => linhas
    .filter(({ tipo }) => tipo !== ' ')
    .slice(0, MAXIMO_LINHAS_NA_BUSCA)
    .map(({ tipo, texto }) => `${tipo} ${texto}`);

const getDetalhe = (acao) => {
    if (acao.estado === 'recusada') return [];
    if (acao.acao === 'comando' || acao.acao === 'servidor') return acao.resultado?.saida ? [acao.resultado.saida.slice(-SAIDA_NA_BUSCA)] : [];
    if (acao.acao === 'parar') return acao.saida ? [acao.saida.slice(-SAIDA_NA_BUSCA)] : [];
    return getLinhasMudadas(acao.linhas);
};

/** Uma ação como texto: só o resumo, ou também as linhas mudadas e o final da saída, para a busca achar. */
export const formatarAcao = (acao, { isCompleta = false } = {}) => [getResumo(acao), ...(isCompleta ? getDetalhe(acao) : [])].join('\n');
