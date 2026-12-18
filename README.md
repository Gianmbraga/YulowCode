# YulowCode

Chat pessoal com o Claude em visual de game e anime. Roda só neste computador e usa a assinatura do Claude já conectada no Claude Code.

## Como abrir

Dê dois cliques no atalho **YulowCode** da área de trabalho ou em `iniciar.cmd`. Para sair, feche a janela do YulowCode que fica minimizada.

Ele abre http://127.0.0.1:5199. Com nvm, usa um Node 22 ou mais novo só nessa janela, sem mudar a versão dos outros projetos; sem nvm, usa o Node instalado.

Se aparecer erro de login, abra um terminal, rode `claude` e depois `/login`.

## Instalar em outro computador

O YulowCode roda no Windows. Cada pessoa usa a própria assinatura do Claude: nada da sua conta, das suas conversas ou dos seus chats vai junto com o repositório.

1. Instale o [Node 22](https://nodejs.org) ou mais novo. Com nvm: `nvm install 22`.
2. Instale o Claude Code (`npm install -g @anthropic-ai/claude-code`), rode `claude` num terminal e faça o `/login` com a sua conta. É essa assinatura que a Yulow usa.
3. Baixe o repositório e dê dois cliques em `iniciar.cmd`. Na primeira vez ele roda o `npm install` sozinho, o que leva alguns minutos e ocupa uns 550 MB, quase tudo do SDK do Claude.

A Yulow começa sem conversas, projetos ou notas. As pastas `dados/` e `conhecimento/` são criadas no próprio computador e nunca entram no Git.

Quando você cita um projeto só pelo nome, ela procura primeiro nas pastas comuns que existirem no computador: `C:\Projetos`, `source\repos` do Visual Studio, Documentos, Área de Trabalho e `D:\`. Com o caminho completo, ela acha em qualquer pasta.

## Seus chats do claude.ai

Exporte em **Configurações > Privacidade > Exportar dados** no claude.ai e coloque o `.zip` na pasta `conhecimento/`. O passo a passo está em [conhecimento/LEIA-ME.md](conhecimento/LEIA-ME.md).

## Conversas salvas

Cada conversa é salva depois de cada resposta, inclusive quando você interrompe no meio. Elas ficam em **Conversas**, no topo, de onde dá para continuar ou apagar.

Numa conversa nova, a Yulow consegue procurar nas outras conversas salvas, além dos chats importados do claude.ai. Pergunte algo como "o que a gente decidiu sobre o projeto X?".

O arquivo de cada conversa fica em `dados/conversas/`. O que o Claude lembra delas fica em `~/.claude/projects/`, numa pasta separada das sessões do Claude Code. Se essa memória for apagada, a conversa continua mesmo assim: o histórico salvo vai junto na mensagem seguinte.

## Anexos

Pelo clipe, arrastando para a caixa ou colando (Ctrl+V), dá para mandar:

- **Código e texto** de qualquer extensão, até 200 KB por arquivo. Texto colado com mais de 15 linhas também vira anexo.
- **Imagens e prints** (PNG, JPG, GIF, WebP), até 20 MB. Antes de enviar, a página reduz a imagem para no máximo 1568 px no lado maior, que é o que o Claude enxerga de qualquer jeito.
- **PDF**, até 10 MB.

Imagens e PDFs ficam guardados em `dados/anexos/` e aparecem no Histórico. Ao apagar a conversa, eles são apagados junto.

## Arquivos do computador

A Yulow lê qualquer arquivo de texto ou código do computador, lista pastas e procura texto dentro delas. Basta citar o caminho completo: "vai em `C:\Projetos\app\src\index.js` e pega a função X".

Ela também abre imagens das pastas (PNG, JPG, GIF e WebP), como um print salvo.

Quando você pede, ela cria, altera, move e renomeia arquivos, manda para a Lixeira e roda comandos como `npm run build`, `npm test`, `dotnet build` e `git status`. Antes de cada ação aparece um cartão com o que vai acontecer: a diferença do arquivo, os caminhos ou o comando e a pasta. Um comando aprovado mostra a saída no mesmo cartão quando termina.

Tudo isso fica salvo na conversa, inclusive o que foi recusado: o **Histórico** mostra os cartões de cada resposta, e a busca da Yulow acha as linhas alteradas e o final da saída dos comandos. Numa conversa nova dá para perguntar "qual foi o erro do build no projeto X?" ou "em que arquivo você mexeu ontem?".

Com a chave **Editar sem perguntar** ligada, no topo, ela segue direto e só mostra o que fez. Continua perguntando quando:
- ela consultou a internet na mesma resposta, porque uma página poderia ter pedido a ação;
- vai apagar algo (sempre vai para a Lixeira);
- o comando não está na lista dos seguros (build, teste, lint, `npm install`, `git status/diff/log`) ou junta comandos com `&&` e `|`;
- ela mudou o `package.json` ou outro arquivo de build sem perguntar e depois quer rodar o build.

Os comandos rodam com a versão do Node do projeto: a do `.nvmrc`, a do campo `engines` do `package.json` ou a 22, entre as instaladas no nvm. Dá para pedir outra: "roda com o Node 16". Servidores e modo watch (`npm run dev`, `npm start`) ficam com você, porque nunca terminam. Cada comando tem até 10 minutos, e o **Parar** interrompe na hora.

Ela não lê arquivos de senha e chave (`.env`, `.pem`, credenciais, `.ssh`), não mexe em pastas do Windows nem nas pastas `conhecimento/` e `dados/`, e não roda comandos que formatam disco, desligam o PC ou mexem no registro.

## Projetos

Escolha ou crie um projeto no seletor ao lado do logo. As conversas novas entram no projeto ativo, e as que ficam fora de projeto aparecem como avulsas. Para trocar uma conversa de projeto, use o ⇄ ao lado dela em **Conversas**.

Para aproveitar algo de outra conversa, não precisa mover nada: a Yulow procura em todas, de qualquer projeto. Diga algo como "na conversa sobre o login tinha uma função de validar e-mail, traz pra cá".

Cada projeto tem **notas**, que a Yulow lê em toda conversa dele: stack, decisões, preferências. Para editar, use o botão **Notas** ou abra `dados/projetos/<nome-do-projeto>.md` no VS Code. O que mudar lá vale a partir da mensagem seguinte.

Quando surge algo que vale lembrar, a Yulow sugere uma anotação num cartão abaixo da fala. Só o seu clique em **Anotar** grava: assim uma página da internet não consegue plantar nada na memória do projeto.

## Estrutura

```
conhecimento/           seus chats exportados e anotações (fora do Git)
dados/                  conversas, projetos e notas, e a pasta de trabalho do Claude (fora do Git)
server/                 servidor local
├── index.js            sobe o servidor e serve o Vite
├── http.js             endereço, porta e a checagem de que o pedido veio da página
├── rotas.js            o que cada endereço /api faz: chat e conversas
├── rotasProjetos.js    endereços /api/projetos
├── arquivos.js         gravação que não corrompe o arquivo se o computador desligar no meio
├── conversas.js        lê, salva e apaga as conversas em dados/conversas/
├── anexos.js           imagens e PDFs das conversas em dados/anexos/
├── projetos.js         projetos e notas em dados/projetos/
├── memoria.js          junta conhecimento/, as conversas salvas e as notas dos projetos para a busca
├── prompt.js           monta o texto enviado ao Claude: pergunta, anexos e histórico
├── chat.js             conversa com o Claude pelo Agent SDK
├── ferramentas.js      o que o Claude pode usar: internet, busca e sugerir anotações
├── ferramentasArquivos.js  ler, listar, procurar, ver imagens, criar, editar, mover e apagar arquivos
├── ferramentaComando.js    rodar um comando na pasta de um projeto
├── arquivosLocais.js   ler, procurar e preparar edições, sem gravar nada antes da decisão
├── operacoesArquivos.js  Lixeira, mover e ler imagens
├── comandos.js         quais comandos rodam, quais são seguros, e rodar com limite de tempo
├── versaoNode.js       a versão do Node de cada projeto, pelo nvm
├── decisoes.js         quando perguntar e quando seguir direto
├── caminhos.js         quais caminhos podem ser lidos e gravados
├── aprovacoes.js       pedidos esperando o clique na tela
├── acoes.js            o registro do que ela fez em cada resposta, salvo na conversa
├── conhecimento.js     lê e pesquisa a pasta conhecimento/
└── persona.js          jeito de falar da personagem e formato das sugestões
src/
├── screens/Chat/       tela (index.jsx), lógica (useChat, useAnexos, useAnotacao, useConversas, useProjetos) e layout (style.css)
├── components/
│   ├── Personagem/     a personagem: desenho (Desenho.jsx), cabelo, quepe e roupa,
│   │                   olhos e bocas (expressoes.jsx), reações (useHumor.js) e movimentos (style.css)
│   ├── CaixaDialogo/   fala do Claude e o que ele está pesquisando
│   ├── TextoMarkdown/  texto formatado do Claude
│   ├── BlocoCodigo/    bloco de código com a linguagem e o botão de copiar
│   ├── PromptInput/    linha de digitação, com anexos
│   ├── ChipAnexo/      um anexo esperando ser enviado
│   ├── Sugestoes/      opções depois da resposta
│   ├── Janela/         janela por cima da tela, usada pelo histórico e pelas conversas
│   ├── HistoricoChat/  conversa completa
│   ├── ListaConversas/ conversas salvas, agrupadas por projeto
│   ├── SeletorProjeto/ projeto ativo, no topo
│   ├── JanelaProjeto/  criar projeto e editar nome e notas
│   ├── CartaoAnotacao/ anotação sugerida pela Yulow, esperando o seu clique
│   └── CartaoAlteracao/ ação no computador para aprovar, e a saída dos comandos
├── services/           comunicação com o servidor (ChatAPI, ConversasAPI, ProjetosAPI)
├── globals/styles/     cores e fontes (theme.css) e cores do realce de código (sintaxe.css)
└── utils/              pincel dos desenhos (traco.js), anexos, datas, efeito de digitação, leitura das sugestões e tempo de ausência
```

## Configuração opcional

| Variável de ambiente | Padrão |
|---|---|
| `YULOWCODE_MODELO` | `claude-opus-5-5` |
| `YULOWCODE_PORTA` | `5199` |
| `YULOWCODE_CONHECIMENTO` | pasta `conhecimento/` |

O padrão de código está em [CLAUDE.md](CLAUDE.md).
