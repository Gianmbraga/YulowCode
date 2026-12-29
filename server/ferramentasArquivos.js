import path from 'node:path';
import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { procurarPorNome } from './buscaPorNome.js';
import { buscarTexto, gravarEdicao, lerArquivo, listarPasta, prepararCriacao, prepararEdicao } from './arquivosLocais.js';
import { validarEscrita, validarLeitura } from './caminhos.js';
import { guardarCopia } from './desfazer.js';
import { criarFerramentaDeDocumento } from './ferramentaDocumento.js';
import { lerImagem, mandarParaLixeira, mover, prepararApagar, prepararMover } from './operacoesArquivos.js';

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });

// A imagem volta como bloco de imagem, que o Claude enxerga; erro volta como texto.
const verImagem = async ({ caminho: entrada }) => {
    const { caminho, erro } = await validarLeitura(entrada);
    if (erro) return responder(erro);
    try {
        const resultado = await lerImagem(caminho);
        if (resultado.erro) return responder(resultado.erro);
        return { content: [{ type: 'image', ...resultado.imagem }, { type: 'text', text: caminho }] };
    } catch (falha) {
        return responder(ERROS_DO_SISTEMA[falha.code] ?? `Não consegui: ${falha.message}`);
    }
};

const ERROS_DO_SISTEMA = {
    ENOENT: 'Esse caminho não existe.',
    EACCES: 'O Windows não deixou acessar esse caminho.',
    EPERM: 'O Windows não deixou acessar esse caminho.',
    EBUSY: 'O arquivo está em uso por outro programa.',
};

// Erro de disco vira resposta para o Claude, que pode tentar outro caminho, em vez de derrubar a conversa.
const comValidacao = (validar, executar) => async (entrada) => {
    const { caminho, erro } = await validar(entrada.caminho ?? entrada.pasta);
    if (erro) return responder(erro);
    try {
        return responder(await executar({ ...entrada, caminho }));
    } catch (falha) {
        return responder(ERROS_DO_SISTEMA[falha.code] ?? `Não consegui: ${falha.message}`);
    }
};

const CAMINHO = z.string().describe('Caminho completo no Windows, por exemplo C:\\Projetos\\app\\src\\index.js');
const SO_LEITURA = { annotations: { readOnlyHint: true }, alwaysLoad: true };

const criarLeitura = () => [
    tool(
        'ler_arquivo',
        'Lê um arquivo do computador do usuário, com o número de cada linha: texto, código, e também PDF, Word (.docx) e Excel (.xlsx), que chegam convertidos em texto (o PDF por página, o Excel por aba, com as colunas separadas por tab). Arquivos grandes vêm em partes: use inicio para continuar.',
        { caminho: CAMINHO, inicio: z.number().int().min(1).optional(), linhas: z.number().int().min(1).max(2000).optional() },
        comValidacao(validarLeitura, lerArquivo),
        SO_LEITURA,
    ),
    tool(
        'listar_pasta',
        'Mostra os arquivos e subpastas de uma pasta do computador do usuário. Subpastas terminam com /.',
        { caminho: CAMINHO },
        comValidacao(validarLeitura, ({ caminho }) => listarPasta(caminho)),
        SO_LEITURA,
    ),
    tool(
        'buscar_nos_arquivos',
        'Procura um texto em todos os arquivos de uma pasta e das subpastas (ignora node_modules, .git, dist e afins). Devolve arquivo:linha: trecho.',
        { pasta: CAMINHO, texto: z.string().min(2), extensao: z.string().optional().describe('Só arquivos com este final, por exemplo .js') },
        comValidacao(validarLeitura, buscarTexto),
        SO_LEITURA,
    ),
    tool(
        'procurar_arquivos',
        'Acha arquivos e pastas pelo nome dentro de uma pasta e das subpastas, como o "procurar" do Explorer. Sem * ou ?, acha nomes que contêm o texto (CadastroEstagioMudas); com eles, segue o padrão (*.csproj, Cadastro*). Pastas terminam com \\. Ignora node_modules, .git, dist e pastas do Windows.',
        {
            pasta: CAMINHO,
            nome: z.string().min(1).describe('Parte do nome ou padrão, por exemplo CadastroEstagioMudas ou *.csproj'),
            tipo: z.enum(['arquivo', 'pasta', 'ambos']).optional(),
        },
        comValidacao(validarLeitura, procurarPorNome),
        SO_LEITURA,
    ),
    tool(
        'ver_imagem',
        'Abre uma imagem do computador do usuário (PNG, JPG, GIF ou WebP, até 3,7 MB) para você ver, como um print ou um layout.',
        { caminho: CAMINHO },
        verImagem,
        SO_LEITURA,
    ),
];

const RECUSADO = 'O usuário recusou. Nada foi feito. Pergunte o que ele prefere.';

// Só grava se decidir disser que sim: pelo clique do usuário, ou sozinho quando ele ligou a chave.
// Antes de gravar, guarda o conteúdo antigo para o botão Desfazer do cartão.
const aplicar = (decidir) => async ({ edicao, erro }) => {
    if (erro) return erro;
    const { conteudo, original, ...resumo } = edicao;
    const { id, isAprovada } = await decidir({ ...resumo, isDesfazivel: true });
    if (!isAprovada) return RECUSADO;
    await guardarCopia({ id, acao: edicao.acao, caminho: edicao.caminho, antes: original, depois: conteudo });
    await gravarEdicao(edicao);
    return `Pronto: ${edicao.acao === 'criar' ? 'arquivo criado' : 'arquivo alterado'} em ${edicao.caminho}.`;
};

const apagar = (decidir) => async ({ caminho }) => {
    const { operacao, erro } = await prepararApagar(caminho);
    if (erro) return erro;
    const { isAprovada } = await decidir(operacao);
    if (!isAprovada) return RECUSADO;
    await mandarParaLixeira(caminho);
    return `Pronto: ${caminho} foi para a Lixeira.`;
};

// O destino passa pelas mesmas checagens da origem: nada de levar um arquivo para uma pasta proibida.
const moverPara = (decidir) => async ({ caminho, destino: entrada }) => {
    const destino = await validarEscrita(entrada);
    if (destino.erro) return `Destino: ${destino.erro}`;
    const { operacao, erro } = await prepararMover({ origem: caminho, destino: destino.caminho });
    if (erro) return erro;
    const { id, isAprovada } = await decidir({ ...operacao, isDesfazivel: true });
    if (!isAprovada) return RECUSADO;
    await mover(operacao);
    await guardarCopia({ id, acao: 'mover', caminho: operacao.caminho, destino: operacao.destino });
    return `Pronto: movido para ${operacao.destino}.`;
};

const criarEscrita = (decidir) => [
    tool(
        'criar_arquivo',
        'Cria um arquivo novo no computador do usuário, com as pastas que faltarem. Não substitui arquivo existente. O usuário pode precisar aprovar antes.',
        { caminho: CAMINHO, conteudo: z.string() },
        comValidacao(validarEscrita, async (entrada) => aplicar(decidir)(await prepararCriacao(entrada))),
    ),
    tool(
        'editar_arquivo',
        'Troca um trecho de um arquivo existente por outro. trecho_atual precisa ser copiado exatamente do arquivo (leia antes) e aparecer uma vez só. O usuário pode precisar aprovar antes.',
        { caminho: CAMINHO, trecho_atual: z.string().min(1), trecho_novo: z.string() },
        comValidacao(validarEscrita, async ({ caminho, trecho_atual: atual, trecho_novo: novo }) => aplicar(decidir)(await prepararEdicao({ caminho, atual, novo }))),
    ),
    tool(
        'apagar',
        'Manda um arquivo ou pasta do computador do usuário para a Lixeira do Windows, de onde ele pode restaurar. O usuário sempre aprova antes.',
        { caminho: CAMINHO },
        comValidacao(validarEscrita, apagar(decidir)),
    ),
    tool(
        'mover',
        'Move ou renomeia um arquivo ou pasta. Para renomear, use a mesma pasta com outro nome. Não substitui nada que já exista no destino. O usuário pode precisar aprovar antes.',
        { caminho: CAMINHO, destino: z.string().describe('Caminho completo novo, com o nome do arquivo ou pasta') },
        comValidacao(validarEscrita, moverPara(decidir)),
    ),
];

/**
 * Arquivos e comandos do computador: ler à vontade (menos segredos); criar, editar, mover, apagar e
 * rodar comandos ou subir servidores só pelo caminho de decidir, que pergunta ao usuário quando precisa.
 */
export const criarServidorDeArquivos = ({ decidir, executar, servidores }) => createSdkMcpServer({
    name: 'arquivos',
    tools: [...criarLeitura(), ...criarEscrita(decidir), criarFerramentaDeDocumento(decidir), executar, ...servidores],
});

const getNome = (caminho) => path.basename(String(caminho ?? ''));

export const DESCRICOES_DE_ARQUIVOS = {
    mcp__arquivos__ler_arquivo: ({ caminho }) => `Lendo ${getNome(caminho)}`,
    mcp__arquivos__listar_pasta: ({ caminho }) => `Olhando a pasta ${getNome(caminho)}`,
    mcp__arquivos__buscar_nos_arquivos: ({ texto, pasta }) => `Procurando "${texto}" em ${getNome(pasta)}`,
    mcp__arquivos__criar_arquivo: ({ caminho }) => `Preparando ${getNome(caminho)}`,
    mcp__arquivos__editar_arquivo: ({ caminho }) => `Preparando uma alteração em ${getNome(caminho)}`,
    mcp__arquivos__criar_documento: ({ caminho }) => `Montando o documento ${getNome(caminho)}`,
    mcp__arquivos__procurar_arquivos: ({ nome, pasta }) => `Procurando "${nome}" pelo nome em ${getNome(pasta) || pasta}`,
    mcp__arquivos__ver_imagem: ({ caminho }) => `Olhando a imagem ${getNome(caminho)}`,
    mcp__arquivos__apagar: ({ caminho }) => `Pedindo para apagar ${getNome(caminho)}`,
    mcp__arquivos__mover: ({ caminho }) => `Preparando para mover ${getNome(caminho)}`,
    mcp__arquivos__executar_comando: ({ comando }) => `Preparando o comando ${String(comando ?? '').slice(0, 60)}`,
    mcp__arquivos__iniciar_servidor: ({ comando }) => `Preparando o servidor ${String(comando ?? '').slice(0, 60)}`,
    mcp__arquivos__ler_log_servidor: () => 'Lendo o log do servidor',
    mcp__arquivos__parar_servidor: () => 'Parando o servidor',
    mcp__arquivos__conferir_endereco: ({ caminho }) => `Conferindo a página ${caminho ?? '/'}`,
    mcp__arquivos__ver_pagina: ({ caminho }) => `Abrindo a página ${caminho ?? '/'} no navegador`,
};

export const FERRAMENTAS_DE_ARQUIVOS = Object.keys(DESCRICOES_DE_ARQUIVOS);
