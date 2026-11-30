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
    functions[Painel de funções<br/>features/functions]
    editor[Editor Monaco<br/>features/editor]
    parser[Parser<br/>features/editor/parser]
    blocks[Painel de blocos Blockly<br/>features/blocks]
    projects[Projetos<br/>features/projects]
    exportIno[Exportar .ino<br/>features/export]
    api[Cliente HTTP<br/>services/api.ts]

    router --> auth
    router --> functions
    router --> editor
    editor -- código --> parser
    parser -- chamadas --> blocks
    functions -- inserir chamada --> editor
    editor --> projects
    editor --> exportIno
    auth --> api
    functions --> api
    projects --> api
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
| `features/auth` | Cadastro, login (e-mail e senha ou Google), logout, sessão e rotas protegidas. |
| `features/functions` | Catálogo de funções (`FunctionsProvider`), busca e detalhes de cada função. |
| `features/editor` | Editor Monaco, sugestões do catálogo, erros sublinhados e o parser. |
| `features/blocks` | Mapeia as chamadas para o estado do Blockly e desenha o painel somente leitura. |
| `features/projects` | Guardar, listar, abrir e apagar projetos. |
| `features/export` | Gera e baixa o sketch `.ino`. |
| `services/api.ts` | Cliente axios: endereço da API, token no cabeçalho e sessão expirada (401). |

## Fluxo principal

O fluxo segue as telas do protótipo no Figma (página "Fluxo do Protótipo"): S01 e S02 (login e cadastro), S03 (área de trabalho), S05 (guardar projeto) e S06 (meus projetos).

```mermaid
sequenceDiagram
  actor U as Usuário
  participant F as Frontend
  participant B as Backend

  U->>F: Entra ou cria conta (S01, S02)
  F->>B: POST /auth/login ou /auth/register
  B-->>F: token JWT e usuário
  F->>B: GET /functions
  B-->>F: catálogo de funções
  U->>F: Escreve as chamadas no editor (S03)
  Note over F: O parser lê o código e o painel<br/>desenha os blocos, na mesma ordem
  U->>F: Guarda o projeto (S05)
  F->>B: POST /projects ou PUT /projects/{id}
  B-->>F: projeto guardado
  U->>F: Abre um projeto guardado (S06)
  F->>B: GET /projects
  B-->>F: projetos do usuário
  Note over F: O código volta ao editor e<br/>os blocos se refazem a partir dele
```
