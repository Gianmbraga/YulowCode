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

Quando você cita um projeto, tela ou arquivo só pelo nome ("onde fica a tela CadastroEstagioMudas?"), ela procura pelo nome, como o Explorer, primeiro nas pastas comuns que existirem no computador: `C:\Projetos`, `source\repos` do Visual Studio, Documentos, Área de Trabalho e `D:\`. Com o caminho completo, ela acha em qualquer pasta.

## Seus chats do claude.ai

Exporte em **Configurações > Privacidade > Exportar dados** no claude.ai e coloque o `.zip` na pasta `conhecimento/`. O passo a passo está em [conhecimento/LEIA-ME.md](conhecimento/LEIA-ME.md).

## Conversas salvas

Cada conversa é salva depois de cada resposta, inclusive quando você interrompe no meio. Elas ficam em **Conversas**, no topo, de onde dá para continuar ou apagar.

Na janela **Conversas**:

- **Buscar:** o campo do topo filtra pelo título enquanto você digita. Com **Enter**, procura também dentro das mensagens, nos anexos de texto e nas ações, e mostra um trecho de onde achou. Valem as conversas que têm todas as palavras, sem ligar para acento ou maiúscula.
- **Renomear (✎):** troca o título. Um título dado à mão não muda mais, nem quando você edita a primeira pergunta.
- **Exportar (⤓):** baixa a conversa como `.md`, com as perguntas, as respostas, os anexos de texto em blocos de código e uma linha para cada ação no computador. Imagens e PDFs aparecem só pelo nome.

Na caixa de diálogo, **Editar** coloca a última pergunta de volta no campo e **Gerar de novo** pede outra resposta para ela. No **Histórico**, qualquer pergunta tem **Editar**. Ao enviar, a pergunta editada e as respostas depois dela são substituídas, e a Yulow esquece o que vinha depois, como se a conversa tivesse seguido outro caminho. Os anexos da pergunta continuam. O que ela mudou nos arquivos nessas respostas fica no disco: use **Desfazer** no Histórico antes de editar, se quiser voltar.

Numa conversa nova, a Yulow consegue procurar nas outras conversas salvas, além dos chats importados do claude.ai. Pergunte algo como "o que a gente decidiu sobre o projeto X?".

O arquivo de cada conversa fica em `dados/conversas/`. O que o Claude lembra delas fica em `~/.claude/projects/`, numa pasta separada das sessões do Claude Code. Se essa memória for apagada, a conversa continua mesmo assim: o histórico salvo vai junto na mensagem seguinte.

## Sobre você

O botão **Sobre você**, no topo, abre as instruções que a Yulow segue em todas as conversas, de qualquer projeto: quem você é, a stack que usa e como prefere as respostas. Por exemplo: "Trabalho com React e .NET. Prefiro respostas curtas e código com nomes em português". É como as instruções personalizadas do claude.ai.

Diferente das notas de um projeto, só você escreve aqui: a Yulow não sugere nem altera. O texto fica em `dados/instrucoes.md`, que também abre no VS Code, e vale a partir da mensagem seguinte.

## Pré-visualização

Blocos de código em `html`, `svg` e `mermaid` ganham o botão **Visualizar**, que abre o resultado numa janela grande: a página funcionando, a imagem ou o diagrama desenhado. Peça algo como "faz uma tela de login" ou "desenha o fluxo desse cadastro". A janela também tem **Recarregar** e **Baixar**.

A página roda isolada: não enxerga o YulowCode nem as suas conversas, e não tem internet, então não carrega nada de fora (CDN, fontes, imagens) e não envia dados. Por isso a Yulow é orientada a entregar tudo num arquivo só. Os scripts da página rodam sozinhos, a não ser que a resposta tenha consultado a internet: aí aparecem desligados, com o botão **Ligar scripts**, pela mesma trava das alterações nos arquivos.

## Modelo e aviso

Abaixo do campo de digitação ficam três ajustes, lembrados neste navegador:

- **Modelo:** Opus 5.5 (o padrão), Sonnet 5.5, Haiku 5.5 ou Fable 5.2. A lista vem da sua assinatura, então só aparece o que ela permite. Dá para trocar no meio de uma conversa: vale a partir da próxima pergunta.
- **Raciocínio:** quanto ela pensa antes de responder. "Padrão" deixa o modelo decidir; "Rápido" serve para perguntas simples e "Máximo" para problemas difíceis, que demoram mais e gastam mais do limite.
- **Avisar ao terminar:** quando a janela do YulowCode não está em foco, toca um som curto e aparece uma notificação do Windows ao fim da resposta, e também quando ela espera a sua aprovação. Na primeira vez o navegador pede permissão; sem ela, só toca o som.

## Anexos

Pelo clipe, arrastando para a caixa ou colando (Ctrl+V), dá para mandar:

- **Código e texto** de qualquer extensão, até 200 KB por arquivo. Texto colado com mais de 15 linhas também vira anexo.
- **Imagens e prints** (PNG, JPG, GIF, WebP), até 20 MB. Antes de enviar, a página reduz a imagem para no máximo 1568 px no lado maior, que é o que o Claude enxerga de qualquer jeito.
- **PDF**, até 10 MB. O Claude lê o texto e vê as páginas, então funciona até com PDF escaneado.
- **Word (`.docx`) e Excel (`.xlsx`)**, até 20 MB. O servidor converte em texto na hora, sem guardar o arquivo, e ele entra como um anexo de texto: o Excel aba por aba, com as colunas separadas por tab. Se o texto passar de 200 KB, peça para a Yulow ler pelo caminho do arquivo, que vai em partes.

Imagens e PDFs ficam guardados em `dados/anexos/` e aparecem no Histórico. Ao apagar a conversa, eles são apagados junto.

## Arquivos do computador

A Yulow lê qualquer arquivo de texto ou código do computador, lista pastas e procura texto dentro delas. Basta citar o caminho completo: "vai em `C:\Projetos\app\src\index.js` e pega a função X".

Ela também abre imagens das pastas (PNG, JPG, GIF e WebP), como um print salvo, e lê PDF, Word (`.docx`) e Excel (`.xlsx`): "lê a planilha `C:\Relatorios\custos.xlsx` e me diz o total de janeiro". Esses documentos chegam para ela como texto, o PDF por página e o Excel por aba. Formatos antigos (`.doc`, `.xls`) precisam ser salvos no novo antes, e um PDF escaneado, sem texto, deve ir pelo clipe, que manda as páginas como imagem.

Ela também **cria** documentos Word (`.docx`), PDF e Excel (`.xlsx`): "faz um relatório em Word com essa tabela" ou "monta uma planilha com os custos por mês". Word e PDF saem de Markdown (títulos, listas, tabelas, negrito, código); o Excel sai aba por aba, com a primeira linha como cabeçalho, em negrito e fixa no topo. Criar segue a regra das outras criações, com o cartão mostrando uma prévia do conteúdo e o botão Desfazer. **Substituir um documento que já existe sempre pede confirmação**, mesmo com a chave ligada, porque a formatação original (fontes, cores, logos) se perde; o Desfazer volta a versão anterior. Ela não edita um trecho de um documento: lê, gera de novo e substitui.

Quando você pede, ela cria, altera, move e renomeia arquivos, manda para a Lixeira e roda comandos como `npm run build`, `npm test`, `dotnet build` e `git status`. Antes de cada ação aparece um cartão com o que vai acontecer: a diferença do arquivo, os caminhos ou o comando e a pasta. Um comando aprovado mostra a saída no mesmo cartão quando termina.

Criações, edições e mudanças de lugar têm um botão **Desfazer** no cartão, também no **Histórico**, por até 30 dias. Ele só volta o arquivo se ninguém mexeu nele depois; com várias alterações no mesmo arquivo, desfaça da mais recente para a mais antiga. Na pergunta seguinte, a Yulow fica sabendo do que foi desfeito. O que foi apagado se recupera pela Lixeira, e comandos não têm como desfazer.

Tudo isso fica salvo na conversa, inclusive o que foi recusado: o **Histórico** mostra os cartões de cada resposta, e a busca da Yulow acha as linhas alteradas e o final da saída dos comandos. Numa conversa nova dá para perguntar "qual foi o erro do build no projeto X?" ou "em que arquivo você mexeu ontem?".

Com a chave **Editar sem perguntar** ligada, no topo, ela segue direto e só mostra o que fez. Continua perguntando quando:
- ela consultou a internet na mesma resposta, porque uma página poderia ter pedido a ação;
- vai apagar algo (sempre vai para a Lixeira);
- o comando não está na lista dos seguros (build, teste, lint, `npm install`, `git status/diff/log`) ou junta comandos com `&&` e `|`;
- ela mudou o `package.json` ou outro arquivo de build sem perguntar e depois quer rodar o build.

Quando um build, teste, lint ou `tsc` termina, a personagem reage por uns 3 segundos, mesmo no meio da resposta: sorri quando passa e fica emburrada quando falha. Comando parado pelo **Parar** não conta.

Os comandos rodam com a versão do Node do projeto: a do `.nvmrc`, a do campo `engines` do `package.json` ou a 22, entre as instaladas no nvm. Dá para pedir outra: "roda com o Node 16". Se o projeto pede uma versão que não está instalada, ela não roda com outra no lugar: avisa qual falta e como instalar (`nvm install 20`, por exemplo), e só tenta com outra versão se você pedir. Cada comando tem até 10 minutos, e o **Parar** interrompe na hora. Servidores e modo watch, que nunca terminam, vão pela seção abaixo.

## Servidores de desenvolvimento

A Yulow sobe o app em segundo plano: "roda o `npm run dev` do projeto X e vê se sobe sem erro". Ela lê o log para saber se compilou, confere se a página responde (só o código, como 200 ou 500) e, depois de alterar um arquivo, olha as linhas novas do log para ver se recompilou ou quebrou.

Ela também abre a página no Edge, sem janela, e recebe um print da tela com os erros de JavaScript, os erros e avisos do console e os pedidos que falharam: "abre a tela de cadastro e vê se ficou certa". Só vê, sem clicar nem digitar. A página só alcança o próprio computador: pedidos para a internet, como fontes do Google ou CDNs, são bloqueados e aparecem numa lista à parte, então a tela pode ficar sem uma fonte de fora.

O servidor continua rodando depois da resposta, para você usar o app, e aparece o botão **Servidores** no topo, com o endereço, o log ao vivo e o botão **Parar**. Todos param quando o YulowCode fecha. Podem rodar até 3 ao mesmo tempo, um por pasta: pedir de novo na mesma pasta usa o que já está no ar.

Subir um servidor segue as regras dos comandos: com a chave **Editar sem perguntar** ligada, os conhecidos (`npm/pnpm/yarn run dev|start|serve`, `dotnet watch`, `dotnet run`, `ng serve`, `npx vite`) sobem direto, a não ser que ela tenha consultado a internet ou mudado um arquivo de build sem perguntar na resposta. Os outros sempre perguntam. Parar não pergunta.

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
├── envio.js            lê o pedido de /api/chat, inclusive a edição de uma pergunta, e de onde a sessão continua
├── rotas.js            o que cada endereço /api faz e o chat
├── rotasConversas.js   endereços /api/conversas: listar, buscar, abrir, renomear, mover e apagar
├── rotasProjetos.js    endereços /api/projetos
├── arquivos.js         gravação que não corrompe o arquivo se o computador desligar no meio
├── conversas.js        lê, salva e apaga as conversas em dados/conversas/
├── anexos.js           imagens e PDFs das conversas em dados/anexos/
├── projetos.js         projetos e notas em dados/projetos/
├── instrucoes.js       as instruções de "Sobre você", em dados/instrucoes.md
├── memoria.js          junta conhecimento/, as conversas salvas e as notas dos projetos para a busca
├── prompt.js           monta o texto enviado ao Claude: pergunta, anexos e histórico
├── chat.js             conversa com o Claude pelo Agent SDK
├── ferramentas.js      o que o Claude pode usar: internet, busca e sugerir anotações
├── ferramentasArquivos.js  ler, listar, procurar, ver imagens, criar, editar, mover e apagar arquivos
├── ferramentaComando.js    rodar um comando na pasta de um projeto
├── ferramentaServidor.js   subir, ler o log, conferir o endereço e parar servidores de desenvolvimento
├── servidoresDev.js    os servidores rodando em segundo plano, com o log; param quando o YulowCode fecha
├── ferramentaNavegador.js  ver_pagina: print e erros de uma página de um servidor dela
├── navegador.js        abre a página no Edge sem janela, bloqueando a internet
├── buscaPorNome.js     achar arquivos e pastas pelo nome, como o "procurar" do Explorer
├── arquivosLocais.js   ler, procurar e preparar edições, sem gravar nada antes da decisão
├── documentos.js       o texto de PDF, Word (.docx) e Excel (.xlsx), para a ler_arquivo e para os anexos
├── criarDocumento.js   criar_documento: prepara o pedido e monta a planilha Excel
├── wordDeMarkdown.js   Word (.docx) a partir de Markdown
├── pdfDeMarkdown.js    PDF a partir de Markdown, impresso pelo Edge sem script e sem rede
├── ferramentaDocumento.js  a ferramenta criar_documento, com aprovação e Desfazer
├── operacoesArquivos.js  Lixeira, mover e ler imagens
├── comandos.js         quais comandos rodam, quais são seguros, e rodar com limite de tempo
├── versaoNode.js       a versão do Node de cada projeto, pelo nvm
├── decisoes.js         quando perguntar e quando seguir direto
├── caminhos.js         quais caminhos podem ser lidos e gravados
├── aprovacoes.js       pedidos esperando o clique na tela
├── acoes.js            o registro do que ela fez em cada resposta, salvo na conversa
├── desfazer.js         cópias de antes de cada alteração, em dados/desfazer/, e o desfazer
├── rotasAcoes.js       endereços /api/aprovacoes e /api/acoes/:id/desfazer
├── rotasServidores.js  endereços /api/servidores: lista, log e parar
├── modelos.js          os modelos da assinatura e o modelo e raciocínio de cada pedido
├── ambiente.js         variáveis de ambiente passadas ao Claude, sem chaves de API
├── conhecimento.js     lê e pesquisa a pasta conhecimento/
└── persona.js          jeito de falar da personagem e formato das sugestões
src/
├── screens/Chat/       tela (index.jsx), lógica (useChat, useAnexos, useAnotacao, useConversas, useProjetos, useAjustes, useEdicaoPergunta, useInstrucoes, useServidores), janelas (Janelas.jsx) e layout (style.css)
├── components/
│   ├── Personagem/     a personagem: desenho (Desenho.jsx), cabelo, quepe, roupa, bolinha do mergulho (chibi.jsx),
│   │                   olhos e bocas (expressoes.jsx), reações (useHumor.js) e movimentos (style.css)
│   ├── CaixaDialogo/   fala do Claude e o que ele está pesquisando
│   ├── TextoMarkdown/  texto formatado do Claude
│   ├── BlocoCodigo/    bloco de código com a linguagem, o botão de copiar e o Visualizar
│   ├── JanelaPrevia/   página, imagem ou diagrama de uma resposta, num iframe isolado
│   ├── PromptInput/    linha de digitação, com anexos
│   ├── ChipAnexo/      um anexo esperando ser enviado
│   ├── Sugestoes/      opções depois da resposta
│   ├── Janela/         janela por cima da tela, usada pelo histórico e pelas conversas
│   ├── HistoricoChat/  conversa completa
│   ├── ListaConversas/ conversas salvas, agrupadas por projeto
│   ├── SeletorProjeto/ projeto ativo, no topo
│   ├── AcoesTopo/      botões do topo: Servidores, Editar sem perguntar, Sobre você, Conversas, Histórico e Nova conversa
│   ├── JanelaServidores/ servidores de desenvolvimento: endereço, log ao vivo e Parar
│   ├── JanelaInstrucoes/ editar as instruções de "Sobre você"
│   ├── JanelaProjeto/  criar projeto e editar nome e notas
│   ├── CartaoAnotacao/ anotação sugerida pela Yulow, esperando o seu clique
│   ├── FaixaEdicao/    aviso acima do campo quando uma pergunta está sendo editada
│   ├── BarraAjustes/   modelo, raciocínio e aviso ao terminar, abaixo do campo
│   ├── CartaoAlteracao/ ação no computador para aprovar, e a saída dos comandos
│   └── ListaAlteracoes/ os cartões das ações da resposta atual
├── services/           comunicação com o servidor (ChatAPI, ConversasAPI, ProjetosAPI, AlteracoesAPI, ModelosAPI, InstrucoesAPI, DocumentosAPI)
├── globals/styles/     cores e fontes (theme.css) e cores do realce de código (sintaxe.css)
└── utils/              pincel dos desenhos (traco.js), anexos, datas, efeito de digitação, leitura das sugestões, tempo de ausência, avisos ao terminar (avisos.js), exportar conversa em Markdown, montar a pré-visualização isolada (previa.js) e desenhar diagramas (useDiagrama.js)
```

## Configuração opcional

| Variável de ambiente | Padrão |
|---|---|
| `YULOWCODE_MODELO` | `claude-opus-5-5` (o que a opção "Opus 5.5" usa) |
| `YULOWCODE_PORTA` | `5199` |
| `YULOWCODE_CONHECIMENTO` | pasta `conhecimento/` |

O padrão de código está em [CLAUDE.md](CLAUDE.md).
