# Padrão de código

Regras para escrever código no YulowCode. A estrutura de pastas está no [README.md](README.md).

## Responsabilidade de cada camada

| Camada | Faz | Não faz |
|---|---|---|
| `screens/` | monta a tela e liga os componentes ao hook | chamar a API direto, montar request |
| `useNomeDaTela.js` | estado, validação e ações da tela | JSX |
| `services/` | chama a API e monta o request | guardar estado, mexer na interface |
| `components/` | exibe o que recebe por props | conhecer regra de uma tela específica |
| `utils/` | funções puras e hooks genéricos | JSX, chamar API |
| `server/` | fala com o Claude pela assinatura | conhecer a interface |

O fluxo é sempre `tela → hook → service → BaseAPI → server`.

## Pastas e nomes

Cada tela, componente ou service tem a própria pasta, com `index.jsx` como entrada (`index.js` quando não há JSX, como nos services):

```
screens/Chat/
├── index.jsx                 só a interface
├── useChat.js                estado e lógica
└── style.css                 só se houver estilo

services/ChatAPI/
└── index.js
```

- Pastas e componentes em `PascalCase`: `HistoricoChat`.
- Variáveis e funções em `camelCase`: `rascunho`, `novaConversa`.
- Services com sufixo `API`. A pasta é `ChatAPI` e o objeto exportado, `chatAPI`.
- Booleanos com `is` ou `has`: `isCarregando`, `hasConversa`.
- Componentes com o nome do que mostram: `CaixaDialogo`, `Personagem`.
- Termos de negócio em português; termos técnicos em inglês.

## Service e hook

- Todo método de service devolve `{ success, data, message }`, vindo do `BaseAPI`. Exemplo em [ChatAPI](src/services/ChatAPI/index.js).
- O hook guarda estado e ações e devolve só o que a tela usa. Exemplo em [useChat.js](src/screens/Chat/useChat.js).
- Valor que pode ser calculado a partir de outro estado não vira `useState`. O humor da personagem, por exemplo, sai de `getHumor`.

## Segurança

- O servidor escuta só em `127.0.0.1` e recusa pedidos de outros sites. Não abra para a rede: quem acessar usa a sua assinatura.
- O Claude tem a internet, a busca nos chats, conversas e notas, os arquivos do computador pelas ferramentas de `ferramentasArquivos.js` e comandos só por `executar_comando` (`ferramentaComando.js`). Não dê a ele `Bash` nem as ferramentas de arquivo do próprio SDK, que não passam pelas checagens abaixo.
- Arquivos de segredo (`.env`, chaves, credenciais, `.ssh`, logins dos navegadores) ficam fora até da leitura e da busca, em `caminhos.js`. Todo caminho passa por `validarLeitura` ou `validarEscrita`, que também conferem o destino de atalhos.
- Toda ação no computador passa por `criarDecisao`, em `decisoes.js`. Criar, editar e mover só acontecem depois do clique, ou direto quando a chave "Editar sem perguntar" está ligada **e** a resposta não usou `WebSearch` nem `WebFetch`. Uma página lida poderia pedir a ação, então nesse caso sempre pergunta. Não tire essa trava.
- Apagar sempre pergunta, mesmo com a chave ligada, e manda para a Lixeira em vez de apagar de vez.
- Desfazer passa os caminhos guardados por `validarEscrita` de novo e só volta o arquivo se o conteúdo não mudou depois da ação, para não apagar o que veio em seguida.
- Comando só roda sem perguntar se estiver na lista `SEGUROS` de `comandos.js` (build, teste, lint, install sem pacote novo, git de leitura), sem operadores como `&&` ou `|`, e se nenhum arquivo de build (`package.json`, `.csproj`, `*.config.js`...) mudou sem perguntar na mesma resposta. Mudar o script de build e rodá-lo seria o mesmo que rodar qualquer comando. Comandos de `PROIBIDOS` não rodam nem com aprovação.
- Servidores de desenvolvimento (`iniciar_servidor`, em `ferramentaServidor.js`) seguem as mesmas regras, com a lista `SERVIDORES_SEGUROS`, e passam por `criarDecisao` como `acao: 'servidor'`. Eles continuam rodando depois da resposta e param quando o YulowCode fecha (`servidoresDev.js`). `conferir_endereco` só acessa `localhost` na porta de um servidor que ela mesma subiu e não devolve o conteúdo da página: não a transforme num jeito de chegar a outros serviços do computador.
- `criar_documento` (`ferramentaDocumento.js`) passa por `criarDecisao` como `acao: 'documento'`. Substituir um documento existente (`isSubstituir`) sempre pergunta, como apagar, e guarda os bytes de antes em `dados/desfazer/`. O PDF é impresso pelo Edge com JavaScript desligado, toda a rede bloqueada e uma política que não carrega nada; o HTML escrito no Markdown vira texto e imagens viram só a legenda, para o PDF não embutir arquivos do disco. Não afrouxe isso.
- `ver_pagina` (`navegador.js`) abre no Edge só `localhost`, na porta de um servidor dela, com os pedidos da página para a internet bloqueados (HTTP e WebSocket), sem service worker e fechando janelas novas. Não libere outros endereços: sites da internet vão pelo `WebFetch`, com as regras dele, e uma página aberta aqui poderia mandar dados para fora.
- Um comando passa por cima do bloqueio de segredos (`type .env`). Por isso a lista segura não pode ganhar comandos que leem ou enviam arquivos à vontade.
- Não grava, move, apaga nem roda comando em pastas do Windows, de programas instalados, nem em `conhecimento/` e `dados/`: as notas só mudam pela rota `/anotacoes`.
- As instruções de "Sobre você" (`dados/instrucoes.md`) vão no prompt de toda conversa e só mudam pela rota `/api/instrucoes`, chamada pelo Salvar da tela. Pelo mesmo motivo das notas, o Claude não ganha ferramenta que grave nelas.
- `sugerir_anotacao` não grava: só manda a sugestão para a tela. Quem escreve nas notas é a rota `/anotacoes`, chamada pelo clique do usuário. Nunca dê ao Claude uma ferramenta que grave nas notas, porque uma página lida pelo `WebFetch` poderia plantar instruções que valeriam em toda conversa do projeto.
- `WebFetch` só abre endereço enviado pelo usuário ou vindo de uma busca, para uma página maliciosa não conseguir levar trechos dos chats embora. Pelo mesmo motivo, `TextoMarkdown` não carrega imagens.
- A pré-visualização (`JanelaPrevia`) roda o código do Claude num iframe com `sandbox` sem `allow-same-origin`, `allow-popups` nem `allow-top-navigation`, e com a política de `previa.js` que bloqueia toda a rede. Assim a página não enxerga o app, não chama `/api` e não envia nada para fora. Os scripts só ligam sozinhos quando a resposta não usou `WebSearch` nem `WebFetch`. Não afrouxe nenhuma dessas três coisas. Diagramas passam pelo Mermaid com `securityLevel: 'strict'`.
- As pastas `conhecimento/` e `dados/` têm chats pessoais: ficam fora do Git e o Vite não as serve.
- Toda rota `/api` passa por `isPedidoDaPagina`, inclusive as de leitura: as conversas salvas são tão pessoais quanto os chats.
- Id que vira nome de arquivo passa por `FORMATO_ID` antes, para um pedido não ler nada fora de `dados/conversas/`. O mesmo vale para os anexos: `/api/anexos` só serve nomes no formato `<uuid>.<extensão>` de `dados/anexos/`.
- Anexo binário só entra se for PNG, JPG, GIF, WebP ou PDF em base64 válido. Outros tipos, como SVG, são recusados, porque poderiam carregar script quando abertos no navegador.

## Regras gerais

1. Cada função faz uma coisa, e o nome diz o quê.
2. Validações saem cedo com `return`, sem `if` dentro de `if`.
3. `const` por padrão, `let` quando o valor muda, nunca `var`.
4. `===` em vez de `==`.
5. Código repetido pela segunda vez vira função em `utils/` ou componente em `components/`.
6. Função com mais de três parâmetros recebe um objeto.
7. Sem `console.log`, import sem uso ou código comentado no commit.
8. Cores e tamanhos que se repetem ficam em `globals/styles/`.
9. Comentário explica o porquê; o código mostra o quê.
10. Arquivo perto de 200 linhas é sinal de que dá para dividir.
11. Senhas e chaves nunca entram em `src/`, porque tudo que está lá chega ao navegador.
