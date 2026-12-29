import { separarResposta } from './respostaParser';

const DESCRICOES_BINARIO = { imagem: 'imagem', pdf: 'PDF' };

// A cerca precisa ser maior que qualquer sequência de crases do conteúdo, senão o bloco fecha antes.
const getCerca = (conteudo) => {
    const maiorSequencia = Math.max(0, ...(conteudo.match(/`+/g) ?? []).map(({ length }) => length));
    return '`'.repeat(Math.max(3, maiorSequencia + 1));
};

// Imagem e PDF ficam só pelo nome, para o arquivo continuar leve.
const formatarAnexo = ({ tipo, nome, conteudo }) => {
    if (typeof conteudo !== 'string') return `*Anexo: ${nome} (${DESCRICOES_BINARIO[tipo] ?? 'arquivo'})*`;
    const cerca = getCerca(conteudo);
    return `**${nome}**\n\n${cerca}${nome.split('.').pop()}\n${conteudo}\n${cerca}`;
};

// O verbo feito e o pedido, para uma ação recusada não parecer que aconteceu.
const VERBOS = {
    criar: ['Criou', 'Pediu para criar'],
    documento: ['Criou o documento', 'Pediu para criar o documento'],
    editar: ['Alterou', 'Pediu para alterar'],
    apagar: ['Mandou para a Lixeira', 'Pediu para mandar para a Lixeira'],
    mover: ['Moveu', 'Pediu para mover'],
    comando: ['Rodou', 'Pediu para rodar'],
    servidor: ['Iniciou o servidor', 'Pediu para iniciar o servidor'],
    parar: ['Parou o servidor', 'Parou o servidor'],
};

const descreverAlvo = ({ acao, caminho, destino, comando }) => {
    if (acao === 'comando' || acao === 'servidor' || acao === 'parar') return `\`${comando}\` em \`${caminho}\``;
    if (acao === 'mover') return `\`${caminho}\` para \`${destino}\``;
    return `\`${caminho}\``;
};

const getEstado = ({ acao, estado, resultado }) => {
    if (estado === 'recusada') return ' (recusado)';
    if (estado === 'desfeita') return ' (desfeito depois)';
    if (acao !== 'comando' || !resultado) return '';
    return resultado.codigo === 0 ? ' (deu certo)' : ' (falhou)';
};

const formatarAcao = (acao) => {
    const [feito, pedido] = VERBOS[acao.acao] ?? [acao.acao, acao.acao];
    return `- ${acao.estado === 'recusada' ? pedido : feito} ${descreverAlvo(acao)}${getEstado(acao)}`;
};

const formatarMensagem = ({ autor, texto, anexos = [], acoes = [] }) => {
    const fala = autor === 'claude' ? separarResposta(texto).fala : texto;
    const partes = [fala.trim(), ...anexos.map(formatarAnexo), acoes.length ? acoes.map(formatarAcao).join('\n') : ''];
    return `### ${autor === 'voce' ? 'Você' : 'Yulow'}\n\n${partes.filter(Boolean).join('\n\n')}`;
};

/** A conversa inteira em Markdown, com título, data, projeto, anexos de texto e um resumo das ações. */
export const montarMarkdown = ({ titulo, atualizadaEm, mensagens }, nomeDoProjeto) => {
    const data = new Date(atualizadaEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const cabecalho = [`# ${titulo}`, `*${data} · ${nomeDoProjeto ? `projeto ${nomeDoProjeto}` : 'conversa avulsa'} · YulowCode*`];
    return `${[...cabecalho, ...mensagens.map(formatarMensagem)].join('\n\n')}\n`;
};

/** "Erro no build da Loja!" vira "erro-no-build-da-loja.md". */
export const getNomeDoArquivo = (titulo) => {
    const nome = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    return `${nome || 'conversa'}.md`;
};
