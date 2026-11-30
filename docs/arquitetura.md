# Arquitetura do frontend

Os diagramas usam [Mermaid](https://mermaid.js.org/), que o GitHub desenha direto neste arquivo. Para mudar um diagrama, edite o texto do bloco `mermaid`.

## Visão geral

O app roda no navegador e conversa com o backend por HTTP. O código escrito no editor é lido no próprio frontend: o parser reconhece as chamadas do catálogo e o painel desenha um bloco para cada uma. O backend guarda usuários, o catálogo de funções e os projetos.

```mermaid
flowchart LR
  user([Usuário])
  google[Google Identity Services]

  subgraph front[Frontend · React + Vite]
    direction TB
    router[Rotas<br/>app/router.tsx]
    auth[Autenticação<br/>features/auth]
    admin[Administração<br/>features/admin]
    functions[Catálogo de funções<br/>features/functions]
    editor[Editor Monaco<br/>features/editor]
    parser[Parser<br/>features/editor/parser]
    blocks[Painel de blocos Blockly<br/>features/blocks]
    projects[Projetos<br/>features/projects]
    exportIno[Exportar .ino<br/>features/export]
    toast[Avisos<br/>ToastProvider]
    api[Cliente HTTP<br/>services/api.ts<br/>services/apiErrors.ts]

    router --> auth
    router -- /app --> editor
    router -- /admin, só ADMIN --> admin
    functions -- inserir chamada --> editor
    functions -- nomes reconhecidos --> parser
    functions -- definições dos blocos --> blocks
    editor -- código --> parser
    parser -- chamadas --> blocks
    blocks <-.->|bloco e linha RF14| editor
    editor -- guardar --> projects
    projects -- abrir projeto --> editor
    editor --> exportIno
    admin -- recarrega o catálogo --> functions
    projects -. sucesso ou erro .-> toast
    admin -. sucesso ou erro .-> toast
    auth --> api
    functions --> api
    projects --> api
    admin --> api
  end

  subgraph back[Backend · NestJS]
    direction TB
    rest[API REST<br/>/auth · /functions · /projects]
    db[(PostgreSQL)]
    rest --> db
  end

  user --> router
  auth -. login com Google .-> google
  api -- JSON + token JWT --> rest
```

| Módulo | Responsabilidade |
|---|---|
| `features/auth` | Cadastro, login (e-mail e senha ou Google), logout, sessão e rotas protegidas (`ProtectedRoute`, `PublicOnlyRoute` e `AdminRoute`). |
| `features/functions` | Catálogo de funções (`FunctionsProvider`, `GET /functions`), busca e detalhes de cada função. O mesmo catálogo dá ao parser os nomes reconhecidos e aos blocos as definições (`blocoDefinicao`). |
| `features/editor` | Editor Monaco, sugestões do catálogo, erros sublinhados, o parser e o destaque da linha ligada ao bloco (RF14). |
| `features/blocks` | Mapeia as chamadas para o estado do Blockly e desenha o painel somente leitura; clicar num bloco destaca a linha de origem. |
| `features/projects` | Guardar, listar, abrir e apagar projetos. Abrir um projeto devolve o código ao editor, e os blocos se refazem a partir dele. |
| `features/export` | Gera e baixa o sketch `.ino`. |
| `features/admin` | Tela `/admin`, só para o perfil ADMIN: cria, edita e apaga funções do catálogo, com pré-visualização do bloco. |
| `components/ui/ToastProvider` | Avisos de sucesso e erro, um provedor por área logada (`/app` e `/admin`), acessados com `useToast()`. |
| `services/api.ts` | Cliente axios: endereço da API, token no cabeçalho e sessão expirada (401). |
| `services/apiErrors.ts` | Mensagem de erro das ações: sem resposta do servidor, o aviso de conexão; nos outros casos, a mensagem da ação. |

## Fluxo principal

O fluxo segue as telas do protótipo no Figma (página "Fluxo do Protótipo"): S01 e S02 (login e cadastro), S03 (área de trabalho), S05 (guardar projeto) e S06 (meus projetos). A administração (S07) fica fora do fluxo principal, só para o perfil ADMIN.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant F as Frontend
  participant B as Backend

  U->>F: Entra ou cria conta (S01, S02)
  alt E-mail e senha
    F->>B: POST /auth/login ou /auth/register
  else Login com o Google
    F->>B: POST /auth/google (credencial do Google)
  end
  B-->>F: token JWT e usuário
  F->>B: GET /functions
  B-->>F: catálogo de funções
  U->>F: Escreve as chamadas no editor (S03)
  Note over F: O parser lê o código com os nomes do catálogo<br/>e o painel desenha os blocos, na mesma ordem
  U->>F: Clica num bloco
  Note over F: A linha de origem é destacada no editor (RF14)
  U->>F: Guarda o projeto (S05)
  F->>B: POST /projects ou PUT /projects/{id}
  B-->>F: projeto guardado
  U->>F: Abre um projeto guardado (S06)
  F->>B: GET /projects
  B-->>F: projetos do usuário
  Note over F: O código volta ao editor e<br/>os blocos se refazem a partir dele
```
