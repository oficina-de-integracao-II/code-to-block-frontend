# Code to Block — Frontend

Aplicação web que permitirá ao usuário escrever chamadas de funções pré-definidas do Arduino em um editor de código e visualizar, em tempo real, os blocos de programação correspondentes, em um estilo semelhante ao Blockly.

> **Importante:** o projeto não compila nem executa código Arduino. A proposta é reconhecer chamadas de funções conhecidas e representá-las visualmente em blocos, com base em um catálogo de funções fornecido pelo backend.

## Sumário

- [Requisitos Funcionais](#requisitos-funcionais)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Configuração do Ambiente](#configuração-do-ambiente)
- [Estratégia de Testes](#estratégia-de-testes)
- [Cronograma](#cronograma)

## Requisitos Funcionais

Os requisitos funcionais estão documentados em [REQUISITOS.md](./REQUISITOS.md).

## Arquitetura

A arquitetura planejada para a aplicação é composta por:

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

Fluxo principal planejado:

1. O usuário realiza o login.
2. O frontend consulta o catálogo de funções da API.
3. O usuário escreve chamadas de funções no editor.
4. O parser identifica as chamadas conhecidas.
5. O painel de blocos é atualizado conforme o código.
6. O usuário salva o projeto pela API.
7. O usuário abre um projeto guardado para continuar de onde parou.

A implementação dessas funcionalidades ocorrerá nas próximas etapas do projeto.

## Tecnologias

| Área | Tecnologia |
|---|---|
| Framework | React |
| Linguagem | TypeScript |
| Editor de código | Monaco Editor (`@monaco-editor/react`) |
| Blocos visuais | Blockly (`blockly`) |
| Build e desenvolvimento | Vite |
| Testes unitários e de componentes | Vitest |
| Testes de interface | React Testing Library |
| Matchers para testes DOM | `@testing-library/jest-dom` |
| Ambiente DOM de testes | jsdom |
| Mock de requisições HTTP | MSW |
| Cobertura de testes | Vitest + V8 |
| Lint | ESLint |
| Formatação | Prettier |
| CI | GitHub Actions |

O Blockly está integrado em `features/blocks`: o painel é somente leitura, carregado sob demanda e recebe as chamadas lidas pelo parser (`SyncedBlocksPanel` liga o código do editor ao painel). O mapeador `mapCallsToBlocks` (função pura) as converte no estado do workspace (formato de `Blockly.serialization`), e os tipos de bloco são registrados a partir do catálogo (`registerBlocks`); uma definição inválida no catálogo é ignorada, com aviso no console, sem afetar os demais blocos. Os blocos ficam separados, e não encadeados, como no protótipo (decisão do time registrada no PR do FE-19). Cores do catálogo dadas por matiz (`colour: 230`) são clareadas para o nome em `ink` ficar legível, e um bloco sem `colour` usa a cor da categoria "Outras" do protótipo. Imagens e cursores do Blockly são servidos pelo app a partir de `public/blockly-media` (cópia de `node_modules/blockly/media`, a atualizar junto com o pacote). Nos testes, ele roda no próprio jsdom. O Monaco Editor já está integrado em `features/editor`: é empacotado localmente pelo Vite (sem CDN), carregado sob demanda na área de trabalho, e o código digitado fica disponível via `useEditor()`. Nos testes, o Monaco é substituído por um `<textarea>` (`src/test/monacoMock.tsx`), registrado em `src/test/setup.ts`. Autenticação (cadastro, login, contexto de sessão) e cliente HTTP já estão integrados.

## Estrutura de Pastas

Estrutura atual e organização planejada:

```text
code-to-block-frontend/
├── .github/
│   └── workflows/
│       └── ci.yml
├── public/
├── src/
│   ├── app/
│   │   └── router.tsx
│   ├── components/
│   │   ├── layout/
│   │   └── ui/
│   ├── features/
│   │   └── auth/
│   ├── test/
│   │   ├── handlers.ts
│   │   ├── server.ts
│   │   └── setup.ts
│   ├── services/
│   ├── types/
│   ├── App.tsx
│   ├── App.test.tsx
│   └── main.tsx
├── .env.example
├── package.json
├── vite.config.ts
├── tsconfig.json
├── REQUISITOS.md
└── README.md
```

À medida que as funcionalidades forem desenvolvidas, a estrutura será expandida com componentes, serviços e módulos em `features/`, incluindo `features/editor` e `features/blocks`.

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

### Executar a aplicação

```bash
npm run dev
```

### Executar os testes

```bash
# Executar todos os testes uma vez
npm run test

# Executar em modo watch
npm run test:watch

# Executar os testes e gerar relatório de cobertura
npm run test:cov

# Executar os testes E2E (na primeira vez, instale os navegadores)
npx playwright install chromium firefox
npm run test:e2e

# Smoke E2E contra o backend real, que precisa estar no ar em http://localhost:3000,
# com o seed do catálogo e CORS_ORIGIN=http://127.0.0.1:5174 (ver o README do backend)
npm run test:e2e:backend
```

### Validar o projeto

```bash
npm run lint
npm run build
```

## Estratégia de Testes

A infraestrutura de testes utiliza Vitest, React Testing Library e MSW.

### Organização dos testes

- **Unitários:** funções isoladas, como o parser e o mapeamento de funções para blocos.
- **Componentes:** comportamento e renderização de componentes React.
- **Integração com API:** chamadas HTTP utilizando MSW para simular as respostas do backend.
- **E2E:** fluxos completos no navegador com Playwright (`e2e/`), com a API simulada por `page.route` para rodar sem o backend. Cada teste roda em Chromium e Firefox, nos tamanhos 1920x1080 (protótipo) e 1280x720 (o menor com as três colunas): projetos `chromium-1920`, `chromium-1280`, `firefox-1920` e `firefox-1280`. O Edge usa o Chromium, então é coberto por ele. `e2e/layout.spec.ts` confere as colunas lado a lado, com o editor como a mais larga, que a página não rola para o lado e que um bloco mais largo que o painel rola até o fim.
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

O Vitest utiliza o provider V8 para gerar relatórios em texto e HTML.

A meta é de pelo menos 70% de cobertura nos módulos `features/editor` e `features/blocks`. O parser (`src/features/editor/parser/`) já tem limite de 90% em `vite.config.ts`, verificado no CI pelo `npm run test:cov`.

### Integração contínua

O GitHub Actions executa:

1. Instalação das dependências.
2. Lint.
3. Testes automatizados.
4. Build da aplicação.
5. Testes E2E (`npm run test:e2e`) em Chromium e Firefox, incluindo o de desempenho.
6. Smoke E2E contra o backend real, em um job separado (`e2e-backend`): faz o checkout do backend na mesma branch de destino do PR (`develop` ou `main`), sobe o Postgres pelo `docker-compose.yml` dele, aplica as migrations e o seed, inicia a API e roda `npm run test:e2e:backend`. Se falhar, o log do backend vai junto com o relatório do Playwright.

A execução com cobertura também deve ser validada no CI conforme a configuração da tarefa de infraestrutura.

## Cronograma

| Sprint | Entregas planejadas |
|---|---|
| 0 | Configuração do projeto, documentação e infraestrutura de testes. |
| 1 | Editor de código e integração inicial com Blockly. |
| 2 | Parser, mapeamento de funções para blocos, integração com a API e testes das funcionalidades. |