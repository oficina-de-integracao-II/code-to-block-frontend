# Code to Block — Frontend

Aplicação web que permite ao usuário escrever chamadas de funções pré-definidas do Arduino em um editor de código e visualizar, em tempo real, os blocos de programação correspondentes, em um estilo semelhante ao Blockly.

> **Importante:** o projeto não compila nem executa código Arduino. A proposta é reconhecer chamadas de funções conhecidas e representá-las visualmente em blocos, com base em um catálogo de funções fornecido pelo backend.

## Sumário

- [Requisitos](#requisitos)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Configuração do Ambiente](#configuração-do-ambiente)
- [Scripts](#scripts)
- [Estratégia de Testes](#estratégia-de-testes)
- [Cronograma](#cronograma)

## Requisitos

Os requisitos funcionais e não funcionais estão documentados em [REQUISITOS.md](./REQUISITOS.md).

## Arquitetura

O diagrama de arquitetura (módulos do frontend, backend e fluxo principal) está em [docs/arquitetura.md](./docs/arquitetura.md). A aplicação é composta por:

- **Editor de código:** recebe as chamadas de funções escritas pelo usuário, sugere as funções do catálogo enquanto ele digita (fora de comentários) e sublinha os erros apontados pelo parser, com a mensagem ao passar o mouse.
- **Parser/interpretador:** identifica as funções conhecidas no código, no próprio frontend.
- **Renderizador de blocos:** representa visualmente as chamadas reconhecidas em um painel Blockly somente leitura (sem toolbox e sem mover, editar ou excluir blocos), com um bloco por chamada, na ordem do código, empilhados verticalmente e com rolagem; um bloco mais largo que o painel (nome de função longo) rola para o lado, e cada barra de rolagem só aparece quando precisa. O painel acompanha o editor com um debounce de 300 ms (RNF01: até 1 segundo); comandos com erro ficam de fora e são sublinhados no editor, sem remover os blocos válidos. Bloco e linha ficam ligados (RF14): clicar num bloco destaca a linha de origem no editor, e a linha do cursor destaca os blocos dela; o destaque sai ao clicar fora ou ao deixar o editor. Como o Blockly ignora o ponteiro nos blocos em somente leitura, o clique é lido direto do SVG. Os tipos de bloco vêm da `blocoDefinicao` de cada função do catálogo.
- **Painel de funções:** apresenta o catálogo de funções disponibilizado pelo backend.
- **Projetos (`features/projects`):** o botão "Guardar" da barra superior salva o código e o estado dos blocos (RF17). Na primeira vez, um diálogo pede o nome e cria o projeto (`POST /projects`); depois, "Guardar" atualiza o mesmo projeto (`PUT /projects/{id}`). Um ponto ao lado do nome e uma faixa avisam sobre alterações não salvas, e um toast confirma o salvamento ou mostra o erro. Antes de enviar, o salvamento espera o catálogo de funções (sem ele o projeto iria sem os blocos) e confere os limites do backend: 10.000 caracteres de código e 50.000 de blocos (JSON). Se o projeto aberto tiver sido apagado, o aviso explica, e o próximo "Guardar" cria um projeto novo com o código atual. O botão "Projetos" lista os projetos do usuário em páginas (`GET /projects`), com uma miniatura dos blocos; abrir um projeto preenche o editor e os blocos se refazem a partir do código (RF18), e apagar pede confirmação (`DELETE /projects/{id}`). Abrir outro projeto ou sair (logout) com alterações não salvas pede para descartá-las, e fechar ou recarregar a aba nesse estado mostra o aviso do navegador. Enquanto guarda ou apaga, o diálogo não fecha, e a resposta de um salvamento que chega depois de abrir outro projeto é ignorada.
- **Administração de funções (`features/admin`, rota `/admin`):** só para o perfil ADMIN (RF19), pelo botão "Administração" da área de trabalho. Lista o catálogo e permite criar, editar e apagar funções (`POST /functions`, `PUT` e `DELETE /functions/{id}`), com pré-visualização do bloco desenhada como no painel. Os erros de validação do backend aparecem nos campos correspondentes, e a falta de permissão (403) tem uma mensagem própria. Depois de cada mudança o catálogo é recarregado. Enquanto uma função é salva, a lista fica travada, e enquanto é apagada, a confirmação não fecha; apagar uma função que já não existe (404) conta como apagada.
- **Telas e navegadores (RNF02, RNF05):** o foco é o desktop. A partir de 1280px a área de trabalho mostra as três colunas lado a lado, com o editor sempre a mais larga: 340 | editor | 480 (medidas do protótipo) a partir de 1536px, e 280 | editor | 360 entre 1280 e 1535px. Entre 1024 e 1279px os blocos ficam abaixo do editor, e no celular as colunas se empilham. Os navegadores suportados são Chromium (Chrome e Edge) e Firefox.
- **Exportação `.ino` (RF20):** o botão "Exportar .ino" baixa o código como sketch do Arduino (`src/features/export/generateIno.ts`). Fica desabilitado com o código vazio ou com erro, para o arquivo não divergir do que foi escrito. O nome do arquivo é o do projeto sem acentos e espaços (`projeto.ino` enquanto não há projeto salvo). Modelo do arquivo: as definições das funções usadas, uma vez cada e na ordem do primeiro uso, um `setup()` que configura como saída os pinos dos motores (5 e 6, fixos no robô; constante `MOTOR_PINS`) e as chamadas no `loop()`, na ordem do código:

  ```cpp
  // Gerado pelo Code to Blocks

  void ParaFrente() {
    digitalWrite(5, HIGH);
    digitalWrite(6, HIGH);
  }

  void Pare() {
    digitalWrite(5, LOW);
  }

  void setup() {
    pinMode(5, OUTPUT);
    pinMode(6, OUTPUT);
  }

  void loop() {
    ParaFrente();
    Pare();
    ParaFrente();
  }
  ```

- **Carregamento, erro e vazio (RNF02):** toda chamada à API mostra que está carregando (esqueleto, texto com `role="status"` ou botão com "…", como "Guardando…" e "Apagando…"), e toda lista tem um estado vazio. Ao carregar uma lista, o erro aparece no lugar dela com "Tentar de novo", como nos frames do protótipo. Ao guardar ou apagar algo, o erro de rede ou do servidor vira um toast; erros de validação ficam no próprio campo, e uma recusa do backend que não aponta um campo fica no formulário até a próxima tentativa. Os toasts vêm do `ToastProvider`, um por área logada (`/app` e `/admin`): as telas chamam `useToast()`, aparece um aviso por vez, e ele sai junto com a sessão, sem chegar à tela de login. Quando o projeto não pode ser guardado por um motivo que tentar de novo não resolve (limite de tamanho, catálogo sem carregar, projeto apagado), o toast mostra esse motivo. Com `apiErrorMessage` (`services/apiErrors.ts`), o erro de rede (servidor sem resposta) mostra "Perdi a conexão. Vamos tentar de novo?", e o erro do servidor mostra a mensagem da ação.
- **Autenticação:** cadastro e login com e-mail/senha, login com Google (Google Identity Services), logout, contexto de sessão (`AuthContext`) com persistência do token, e rotas protegidas (`ProtectedRoute`/`PublicOnlyRoute`).
- **API backend:** fornece o catálogo e oferece operações para autenticação e gerenciamento de projetos.

Fluxo principal:

1. O usuário realiza o login (e-mail e senha ou Google).
2. O frontend consulta o catálogo de funções da API.
3. O usuário escreve chamadas de funções no editor.
4. O parser identifica as chamadas conhecidas.
5. O painel de blocos é atualizado conforme o código.
6. O usuário salva o projeto pela API.
7. O usuário abre um projeto guardado para continuar de onde parou.

## Tecnologias

| Área | Tecnologia |
|---|---|
| Framework | React |
| Linguagem | TypeScript |
| Rotas | React Router |
| Estilos | Tailwind CSS |
| Cliente HTTP | axios |
| Editor de código | Monaco Editor (`@monaco-editor/react`) |
| Blocos visuais | Blockly (`blockly`) |
| Build e desenvolvimento | Vite |
| Testes unitários e de componentes | Vitest |
| Testes de interface | React Testing Library |
| Matchers para testes DOM | `@testing-library/jest-dom` |
| Ambiente DOM de testes | jsdom |
| Mock de requisições HTTP | MSW |
| Testes E2E | Playwright (Chromium e Firefox) |
| Cobertura de testes | Vitest + V8 |
| Lint | ESLint |
| Formatação | Prettier |
| CI | GitHub Actions |

O Blockly está integrado em `features/blocks`: o painel é somente leitura, carregado sob demanda e recebe as chamadas lidas pelo parser (`SyncedBlocksPanel` liga o código do editor ao painel). O mapeador `mapCallsToBlocks` (função pura) as converte no estado do workspace (formato de `Blockly.serialization`), e os tipos de bloco são registrados a partir do catálogo (`registerBlocks`); uma definição inválida no catálogo é ignorada, com aviso no console, sem afetar os demais blocos. Os blocos ficam separados, e não encadeados, como no protótipo (decisão do time registrada no PR do FE-19). Cores do catálogo dadas por matiz (`colour: 230`) são clareadas para o nome em `ink` ficar legível, e um bloco sem `colour` usa a cor da categoria "Outras" do protótipo. Imagens e cursores do Blockly são servidos pelo app a partir de `public/blockly-media` (cópia de `node_modules/blockly/media`, a atualizar junto com o pacote). Nos testes, ele roda no próprio jsdom. O Monaco Editor fica em `features/editor`: é empacotado localmente pelo Vite (sem CDN), carregado sob demanda na área de trabalho, e o código digitado fica disponível via `useEditor()`. Nos testes, o Monaco é substituído por um `<textarea>` (`src/test/monacoMock.tsx`), registrado em `src/test/setup.ts`.

## Estrutura de Pastas

```text
code-to-block-frontend/
├── .github/workflows/ci.yml     # CI: lint, testes, cobertura, build e E2E
├── docs/arquitetura.md          # Diagramas de arquitetura e do fluxo principal
├── e2e/                         # Testes E2E (Playwright) e smoke contra o backend real
├── public/                      # Arquivos estáticos (inclui as imagens do Blockly)
├── src/
│   ├── app/router.tsx           # Rotas (/login, /register, /app e /admin) e provedores de cada área
│   ├── assets/                  # Ícones, logo e mascote do protótipo
│   ├── components/
│   │   ├── layout/              # Estrutura das telas (área de trabalho, login)
│   │   └── ui/                  # Componentes do protótipo (botão, campo, diálogo, toast e ToastProvider)
│   ├── features/
│   │   ├── admin/               # Administração do catálogo de funções (rota /admin)
│   │   ├── auth/                # Cadastro, login, Google, sessão e rotas protegidas (inclusive a de ADMIN)
│   │   ├── blocks/              # Painel Blockly e mapeamento de chamadas para blocos
│   │   ├── editor/              # Editor Monaco, sugestões e parser
│   │   ├── export/              # Exportação do sketch .ino
│   │   ├── functions/           # Catálogo de funções e detalhes de cada uma
│   │   └── projects/            # Guardar, listar, abrir e apagar projetos
│   ├── hooks/                   # Hooks reutilizáveis
│   ├── services/
│   │   ├── api.ts               # Cliente HTTP da API
│   │   └── apiErrors.ts         # Mensagem de erro das ações (sem conexão ou falha do servidor)
│   ├── test/                    # Setup dos testes, MSW e mock do Monaco
│   ├── types/                   # Tipos globais (Google Identity Services)
│   ├── App.tsx                  # Componente raiz, que renderiza o AppRouter (com App.test.tsx)
│   ├── index.css                # Tailwind e tokens visuais do protótipo
│   └── main.tsx                 # Ponto de entrada: monta o App
├── .env.example
├── package.json                 # Dependências e scripts
├── playwright.config.ts         # Suíte E2E principal (API simulada)
├── playwright.backend.config.ts # Smoke E2E contra o backend real
├── vite.config.ts               # Vite, Vitest e limites de cobertura
├── REQUISITOS.md
└── README.md
```

Cada funcionalidade fica em sua pasta em `features/`, com os componentes, a chamada à API e os testes juntos.

## Configuração do Ambiente

### Pré-requisitos

- Node.js 22.12 ou mais recente (exigido pelo Vite e pelo Blockly; o CI usa o 22).
- npm.

### Instalação

```bash
git clone https://github.com/oficina-de-integracao-II/code-to-block-frontend.git
cd code-to-block-frontend
npm ci
```

### Variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

- `VITE_API_URL`: URL base da API do backend, usada pelo cliente HTTP (`src/services/api.ts`) e pelas chamadas de autenticação.
- `VITE_GOOGLE_CLIENT_ID`: Client ID OAuth do Google (o mesmo configurado no backend), usado pelo botão "Entrar com Google" via Google Identity Services. Sem essa variável, o botão não é renderizado e a tela de login mostra uma mensagem de erro, sem travar o restante do formulário.

Nos testes E2E, o Playwright sobe o app com valores próprios (`webServer.env` em `playwright.config.ts`), sem depender do `.env`: `VITE_API_URL=http://localhost:3000`, o endereço que os testes simulam, e um `VITE_GOOGLE_CLIENT_ID` falso, porque o script do Google é trocado por um stub.

### Executar a aplicação

```bash
npm run dev
```

O app abre em `http://localhost:5173` e precisa do backend no endereço de `VITE_API_URL` (veja o README do `code-to-block-backend` para subir a API e o banco).

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Sobe o app em modo de desenvolvimento (Vite). |
| `npm run build` | Confere os tipos (`tsc -b`) e gera a versão de produção em `dist/`. |
| `npm run lint` | Roda o ESLint em todo o projeto. |
| `npm run test` | Roda os testes de unidade e de componentes (Vitest) uma vez. |
| `npm run test:watch` | Roda os testes em modo watch. |
| `npm run test:cov` | Roda os testes com cobertura e falha abaixo do mínimo (veja [Cobertura](#cobertura)). |
| `npm run test:e2e` | Roda a suíte E2E (Playwright) com a API simulada, em Chromium e Firefox. |
| `npm run test:e2e:backend` | Roda o smoke E2E contra o backend real. |

Antes do primeiro `test:e2e`, instale os navegadores do Playwright:

```bash
npx playwright install chromium firefox
```

O `test:e2e:backend` precisa do backend no ar em `http://localhost:3000`, com o seed do catálogo e `CORS_ORIGIN=http://127.0.0.1:5174` (o endereço que o Playwright usa; veja o README do backend).

## Estratégia de Testes

Os testes de unidade e de componentes usam Vitest, React Testing Library e MSW; os E2E usam Playwright.

### Organização dos testes

- **Unitários:** funções isoladas, como o parser e o mapeamento de funções para blocos.
- **Componentes:** comportamento e renderização de componentes React.
- **Integração com API:** chamadas HTTP utilizando MSW para simular as respostas do backend.
- **E2E:** fluxos completos no navegador com Playwright (`e2e/`), com a API simulada por `page.route` para rodar sem o backend. Cada teste roda em Chromium e Firefox, nos tamanhos 1920x1080 (protótipo) e 1280x720 (o menor com as três colunas): projetos `chromium-1920`, `chromium-1280`, `firefox-1920` e `firefox-1280`. O Edge usa o Chromium, então é coberto por ele. `e2e/layout.spec.ts` confere as colunas lado a lado, com o editor como a mais larga, que a página não rola para o lado e que um bloco mais largo que o painel rola até o fim. No CI, cada teste tem até 2 repetições, mas um teste que só passa na repetição reprova o job (`failOnFlakyTests`): a suíte precisa ser estável, e o relatório mostra o que oscilou.
- **Fluxos principais (E2E):** cada fluxo crítico tem seu arquivo em `e2e/`. São eles:
  - `auth.spec.ts`: cadastro, login com e-mail e senha, logout e login com o Google.
  - `editor-blocks.spec.ts`: escrever o código e ver os blocos.
  - `projects.spec.ts`: guardar e carregar o projeto.
  - `export-ino.spec.ts`: exportar o `.ino`.

  O login com o Google usa um stub (`e2e/googleStub.ts`): o `page.route` troca o script do Google Identity Services por um botão que devolve uma credencial de teste, e o `VITE_GOOGLE_CLIENT_ID` do servidor de teste é falso. Toda spec que passa pela tela de login usa esse stub; sem ele, o app baixaria o script de verdade, e o teste passaria a depender da rede e do Google.
- **Smoke contra o backend real:** `e2e/backend.smoke.ts` roda o fluxo principal sem API simulada: cadastro, catálogo do seed, blocos e projeto guardado e reaberto do banco. Roda com `npm run test:e2e:backend` (`playwright.backend.config.ts`). Os arquivos `*.smoke.ts` ficam fora da suíte principal, que só roda `*.spec.ts`. Cada execução cadastra um e-mail novo, para poder repetir no mesmo banco.
- **Desempenho:** `e2e/render-performance.spec.ts` comprova o RNF01 no Chromium em 1280x720, no projeto `desempenho`, que só começa quando os outros terminam: a medição roda sozinha na máquina, sem disputar com os demais testes. 100 chamadas viram blocos em menos de 1 segundo depois da digitação. O tempo medido aparece no log da execução e no relatório do Playwright. O teste roda sem repetições: passar do limite uma vez já falha o teste e o CI.

Os testes devem ficar próximos dos módulos correspondentes ou em arquivos `.test.ts` e `.test.tsx`, seguindo o padrão adotado pelo projeto.

### Utilização do MSW

Os arquivos relacionados aos mocks ficam em `src/test/`:

- `handlers.ts`: define os handlers das requisições HTTP simuladas.
- `server.ts`: configura o servidor MSW para os testes.
- `setup.ts`: inicia e encerra o servidor e restaura os handlers entre os testes.

Para adicionar um mock, registre um handler em `handlers.ts` ou configure uma resposta específica no teste com `server.use()`. As requisições não interceptadas geram erro durante os testes.

O contrato OpenAPI do backend está em `openapi.yaml` no repositório `code-to-block-backend`. Os handlers de `src/test/handlers.ts` seguem esse contrato (nomes de campos, status codes e formato de erro).

### Cobertura

O Vitest usa o provider V8 e mede todo o código de `src/`, inclusive arquivos que nenhum teste importa. Ficam de fora só os utilitários de teste (`src/test/`), os tipos (`*.d.ts`) e o ponto de entrada (`main.tsx`). O `npm run test:cov` gera o relatório em `coverage/`: a tabela no terminal, o resumo em `coverage-summary.txt` e o HTML em `index.html`.

A cobertura mínima fica em `vite.config.ts` e é verificada no CI: abaixo dela, o `npm run test:cov` falha, e o PR também.

| Escopo | Mínimo (instruções, branches, funções e linhas) |
|---|---|
| Todo o código de `src/` | 90% |
| Editor (`src/features/editor/`) | 70%, para uma queda no módulo não ficar escondida pelo total |
| Blocos (`src/features/blocks/`) | 70%, pelo mesmo motivo |
| Parser (`src/features/editor/parser/`) | 90%, exigido desde a task do parser; continua mesmo se o mínimo global mudar |

A cada execução, o CI publica o resumo da cobertura na página da execução do PR e anexa o relatório HTML como artefato (`coverage-report`).

### Integração contínua

O GitHub Actions executa:

1. Instalação das dependências.
2. Lint.
3. Testes automatizados.
4. Cobertura com o mínimo exigido (`npm run test:cov`), com o resumo na página da execução e o relatório HTML como artefato.
5. Build da aplicação.
6. Testes E2E (`npm run test:e2e`) em Chromium e Firefox, incluindo o de desempenho.
7. Smoke E2E contra o backend real, em um job separado (`e2e-backend`): faz o checkout do backend na mesma branch de destino do PR (`develop` ou `main`), sobe o Postgres pelo `docker-compose.yml` dele, aplica as migrations e o seed, inicia a API e roda `npm run test:e2e:backend`. Se falhar, o log do backend vai junto com o relatório do Playwright.

## Cronograma

O trabalho foi dividido em marcos (milestones das issues), todos entregues:

| Marco | Entregas |
|---|---|
| M0 - Setup e infraestrutura de testes | Projeto React + TypeScript com Vite, CI, Vitest e MSW, Playwright e estrutura base (rotas, layout e cliente HTTP). |
| M1 - Autenticação | Cadastro, login com e-mail e senha, login com o Google, logout e rotas protegidas. |
| M2 - Catálogo e editor | Catálogo de funções, painel e detalhe das funções, editor Monaco, parser, marcadores de erro e autocomplete. |
| M3 - Visualização em blocos | Painel Blockly somente leitura, mapeamento para blocos, sincronização em tempo real, ligação entre bloco e linha e teste de desempenho. |
| M4 - Projetos | Guardar, listar, abrir e apagar projetos, exportação `.ino` e administração de funções. |
| M5 - Qualidade e entrega | Estados de carregamento, erro e vazio, responsividade e navegadores, suíte E2E e documentação final. |
