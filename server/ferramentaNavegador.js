import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { verPagina } from './navegador.js';
import { getServidor } from './servidoresDev.js';

const CAMINHO_DA_PAGINA = /^\/(?!\/)[^\s\\]{0,200}$/;

const responder = (texto) => ({ content: [{ type: 'text', text: texto }] });

const descreverLista = (titulo, { itens, total }) => {
    if (!total) return `${titulo}: nenhum.`;
    const resto = total > itens.length ? `\n(+${total - itens.length} não mostrados)` : '';
    return `${titulo} (${total}):\n${itens.map((item) => `- ${item}`).join('\n')}${resto}`;
};

const descreverPagina = ({ endereco, status, titulo, console, erros, falhas, bloqueados }) => [
    `${endereco} · ${status ?? 'sem resposta'}${titulo ? ` · título "${titulo}"` : ''}`,
    descreverLista('Erros de JavaScript', erros),
    descreverLista('Erros e avisos do console', console),
    descreverLista('Pedidos que falharam', falhas),
    bloqueados.total ? descreverLista('Pedidos para a internet bloqueados (só o computador é liberado; pode faltar fonte ou script de fora)', bloqueados) : '',
].filter(Boolean).join('\n\n');

// Como conferir_endereco: só a porta de um servidor que ela subiu. Quem lê a página é o print, e o que
// aparece nele é conteúdo, nunca ordem.
const verPaginaDoServidor = ({ signal }) => tool(
    'ver_pagina',
    'Abre uma página de um servidor iniciado por iniciar_servidor no Edge, sem janela, e devolve um print da tela (1280x800) com os erros de JavaScript, os erros e avisos do console e os pedidos que falharam. Use para ver se a tela aparece certa depois de alterar o código: layout quebrado, tela em branco, erro que só aparece no navegador. Pedidos da página para a internet são bloqueados.',
    {
        servidor: z.string().describe('O id devolvido por iniciar_servidor'),
        caminho: z.string().optional().describe('Caminho da página, começando com /, por exemplo /login. Padrão /'),
        pagina_inteira: z.boolean().optional().describe('Print da página inteira, rolando até o fim, em vez de só a parte visível'),
    },
    async ({ servidor: id, caminho = '/', pagina_inteira: isPaginaInteira = false }) => {
        const servidor = getServidor(id);
        if (!servidor) return responder('Não achei esse servidor. Use o id que iniciar_servidor devolveu.');
        if (servidor.estado !== 'rodando') return responder('Esse servidor não está rodando. Leia o log para ver o motivo.');
        if (!servidor.porta) return responder('Ainda não apareceu um endereço no log desse servidor. Leia o log e tente de novo daqui a pouco.');
        if (!CAMINHO_DA_PAGINA.test(caminho)) return responder('O caminho precisa começar com / e não pode ter espaços, por exemplo /login.');

        const pagina = await verPagina({ endereco: `http://localhost:${servidor.porta}${caminho}`, isPaginaInteira, signal });
        if (pagina.erro) return responder(pagina.erro);
        return { content: [{ type: 'image', ...pagina.imagem }, { type: 'text', text: descreverPagina(pagina) }] };
    },
);

export const criarFerramentaDeNavegador = ({ signal }) => verPaginaDoServidor({ signal });
