import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { validarEscrita } from './caminhos.js';
import { gerarDocumento, lerAtual, prepararDocumento } from './criarDocumento.js';
import { gravarComSeguranca } from './arquivos.js';
import { guardarCopiaDeDocumento } from './desfazer.js';

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });
const RECUSADO = 'O usuário recusou. Nada foi feito. Pergunte o que ele prefere.';

const CELULA = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const ABA = z.object({
    nome: z.string().describe('Nome da aba'),
    linhas: z.array(z.array(CELULA)).describe('Linhas da aba; a primeira é o cabeçalho. Números como número, não como texto.'),
});

// Gera antes de pedir: um erro de conversão aparece para a Yulow, e não depois do clique do usuário.
const criar = (decidir) => async (entrada) => {
    const { caminho, erro: erroDeCaminho } = await validarEscrita(entrada.caminho);
    if (erroDeCaminho) return responder(erroDeCaminho);
    const { operacao, dados, erro } = await prepararDocumento({ ...entrada, caminho });
    if (erro) return responder(erro);

    let bytes;
    try {
        bytes = await gerarDocumento(dados);
    } catch (falha) {
        return responder(`Não consegui montar o ${dados.formato}: ${falha.message}`);
    }

    const { id, isAprovada } = await decidir({ ...operacao, isDesfazivel: true });
    if (!isAprovada) return responder(RECUSADO);
    try {
        const antes = operacao.isSubstituir ? await lerAtual(caminho) : null;
        await guardarCopiaDeDocumento({ id, caminho, antes, depois: bytes });
        await gravarComSeguranca(caminho, bytes);
    } catch (falha) {
        return responder(falha.code === 'EBUSY' || falha.code === 'EPERM'
            ? 'O arquivo está aberto em outro programa (Word, Excel, leitor de PDF). Peça para o usuário fechar e tente de novo.'
            : `Não consegui gravar: ${falha.message}`);
    }
    return responder(`Pronto: ${dados.formato} ${operacao.isSubstituir ? 'substituído' : 'criado'} em ${caminho}.`);
};

/** criar_documento: Word e PDF a partir de Markdown, Excel a partir de abas. Passa por decidir, como criar_arquivo. */
export const criarFerramentaDeDocumento = (decidir) => tool(
    'criar_documento',
    'Cria um documento Word (.docx), PDF (.pdf) ou Excel (.xlsx) no computador do usuário. Word e PDF: mande conteudo em Markdown (títulos, listas, tabelas, negrito, blocos de código). Excel: mande abas, cada uma com nome e linhas (a primeira é o cabeçalho). Não substitui arquivo existente, a não ser com substituir: true, e aí o usuário sempre confirma. O usuário pode precisar aprovar antes.',
    {
        caminho: z.string().describe('Caminho completo no Windows, terminando em .docx, .pdf ou .xlsx'),
        conteudo: z.string().optional().describe('Markdown do documento (Word e PDF)'),
        abas: z.array(ABA).optional().describe('Abas da planilha (Excel)'),
        titulo: z.string().optional().describe('Título do documento, nas propriedades do arquivo'),
        substituir: z.boolean().optional().describe('true para trocar um documento que já existe'),
    },
    criar(decidir),
);
