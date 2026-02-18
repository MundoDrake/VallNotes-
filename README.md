# Plane.so Clone - Sistema de Gestão de Projetos

Sistema completo de gestão de projetos inspirado no Plane.so, construído com React + TypeScript + Tauri (Rust) + SQLite.

## 🚀 Visão Geral

Aplicativo local-first para gestão de projetos com arquitetura robusta, auditoria completa e IDs sequenciais estáveis.

## ✨ Funcionalidades Principais

### 📋 Workspaces & Projetos
- **Workspaces**: Espaços de trabalho isolados
- **Projetos**: Cada projeto com identificador único (PRJ-1, PRJ-2...)
- **Estados Customizáveis**: Backlog → Todo → In Progress → Done

### 🎯 Work Items (Issues)
- **IDs Sequenciais**: WI-1, WI-2, WI-3... (nunca reutilizados)
- **Hierarquia Completa**:
  - Epic (EPIC-1) → Work Item (WI-42) → Sub-Work Item (WI-43)
- **Relacionamentos**: blocks, blocked_by, relates_to, duplicate_of
- **Atributos**: Priority, Assignee, Due Date, Estimate (story points)

### 📊 Epics
- Agrupamento de Work Items
- Estados: backlog → in_progress → completed
- Progresso automático baseado nos WIs vinculados

### 🗂️ Módulos
- Agrupamento temático de Work Items
- **Progresso Detalhado**:
  - % de conclusão por quantidade
  - % de conclusão por story points
  - Status automático (planned → in_progress → completed)

### 🔄 Cycles (Sprints)
- **Datas de Início/Fim**: Controle completo de períodos
- **Status Automático**: upcoming → active → completed
- **Cycle Ativo**: Detecta automaticamente o sprint atual
- **Burn-down Stats**:
  - Total, completados, em progresso
  - % de conclusão
  - Dias restantes
- **Mover Pendentes**: Transfere WIs não completados para próximo sprint

### 👁️ Views (Visualizações)
- **Layouts**: List, Kanban, Calendar, Gantt, Spreadsheet
- **Filtros**: State, Priority, Assignee, Dates, Module, Cycle
- **Agrupamento**: Group by + Sub-group by
- **Tipos**: Project View (pública) ou Personal View (privada)
- **Favoritos**: Marcar views importantes

### 📄 Pages (Documentação)
- **Tipos**: Meeting Notes, Spec/RFC, Wiki, Brainstorm
- **Editor Rich Text**: JSON-based (BlockNote/TipTap)
- **Hierarquia**: Páginas aninhadas
- **Menções**: @WI-42 cria vínculos automáticos
- **Visibilidade**: Public (time) ou Private (somente eu)

### 🔒 Segurança & Auditoria
- **Soft Delete**: Nada é permanentemente deletado
- **Audit Log**: Tabela `events` append-only
  - Toda mudança registrada (created, updated, deleted, state_changed)
  - Actor, timestamp, from_state → to_state
  - Permite undo/redo e debugging
- **IDs Estáveis**: Nunca reutilizados, mesmo após deleção

## 🏗️ Arquitetura

### IDs Padronizados
```
PRJ-1, PRJ-2...      # Projetos
WI-1, WI-2...        # Work Items
EPIC-1, EPIC-2...    # Epics
MOD-1, MOD-2...      # Módulos
CYC-1, CYC-2...      # Cycles/Sprints
VW-1, VW-2...        # Views
PG-1, PG-2...        # Pages
```

### Hierarquia de Dados
```
Workspace
└── Project (PRJ-1)
    ├── States (Backlog, Todo, In Progress, Done)
    ├── Epics (EPIC-1)
    │   └── Work Items (WI-42)
    ├── Modules (MOD-1)
    │   └── Work Items
    ├── Cycles (CYC-1 - Sprint)
    │   └── Work Items
    ├── Views (VW-1)
    └── Pages (PG-1)
        └── Sub-pages
```

### Banco de Dados (SQLite)

**Tabelas Principais:**
- `workspaces`, `projects`
- `issues` (Work Items) - com epic_id, parent_id, cycle_id, module_id
- `epics`, `modules`, `cycles`
- `views`, `pages`
- `states`, `labels`
- `issue_relations` (blocks, blocked_by, relates_to)
- `events` (audit log)

**Features:**
- Soft delete em todas entidades (`deleted_at`)
- Índices otimizados para queries frequentes
- Sequências atômicas por projeto (wi_sequence, epic_sequence, etc.)
- Foreign keys com CASCADE

## 🛠️ Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Tauri (Rust)
- **Database**: SQLite (rusqlite)
- **Editor**: TipTap / BlockNote
- **UI**: Tailwind CSS + shadcn/ui
- **State**: Zustand
- **Query**: TanStack Query

## 🚀 Desenvolvimento

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run tauri-dev

# Build para produção
npm run tauri-build
```

## 📁 Estrutura do Projeto

```
src/
├── components/          # Componentes React
├── hooks/              # Hooks customizados (useIssues, useCycles, etc.)
├── types/              # TypeScript types
├── utils/              # Utilitários
└── main.tsx           # Entry point

src-tauri/src/
├── commands/           # Comandos Tauri expostos ao frontend
│   ├── plane.rs       # CRUD de Projects, Issues, Epics, etc.
│   ├── backup.rs      # Backup/Restore
│   └── dashboard.rs   # Quick links
├── db.rs              # Database operations + migrations
├── models.rs          # Structs (Issue, Epic, Cycle, etc.)
├── ids.rs             # Sistema de IDs sequenciais
├── audit.rs           # Sistema de auditoria
└── lib.rs            # Configuração Tauri
```

## 🔧 Comandos Tauri Disponíveis

### Projects
- `create_project`, `get_projects`

### Issues (Work Items)
- `create_issue`, `get_issues`, `update_issue`, `delete_issue`
- `get_issues_by_state`, `get_issues_by_epic`, `get_sub_issues`

### Epics
- `create_epic`, `get_epics`, `update_epic`, `delete_epic`
- `move_issue_to_epic`

### Modules
- `create_module`, `get_modules`, `update_module`, `delete_module`
- `get_module_stats`, `get_module_progress`, `auto_update_module_status`

### Cycles
- `create_cycle`, `get_cycles`, `update_cycle`, `delete_cycle`
- `get_active_cycle`, `get_cycle_stats`, `update_cycles_status`
- `move_pending_to_next_cycle`

### Views
- `create_view`, `get_views`, `update_view`, `delete_view`

### Pages
- `create_page`, `get_pages`, `get_page_children`, `update_page`, `delete_page`

### Relations
- `create_issue_relation`, `delete_issue_relation`, `get_issue_relations`

## 📝 Convenções

### Criação de Work Items
```typescript
// ID gerado automaticamente (ex: WI-42)
const issue = await createIssue({
  project_id: "PRJ-1",
  title: "Implementar login",
  priority: "high",
  epic_id: "EPIC-1",      // Opcional
  module_id: "MOD-1",     // Opcional
  parent_id: "WI-41",     // Para sub-tasks
})
```

### Filtros em Views
```typescript
const view = await createView({
  project_id: "PRJ-1",
  name: "Minhas Tasks",
  layout: "kanban",
  filters: JSON.stringify({
    state: ["todo", "in_progress"],
    assignee: "user-123",
    priority: ["high", "urgent"]
  }),
  group_by: "state"
})
```

## 🧪 Testes

```bash
# Testes Rust (backend)
cd src-tauri && cargo test

# Testes React (frontend)
npm run test
```

## 📦 Build & Distribuição

```bash
# Build otimizado
npm run tauri-build

# O executável será gerado em:
# src-tauri/target/release/notion-md.exe
```

## 🔄 Roadmap

- [x] Infraestrutura (IDs, Soft Delete, Auditoria)
- [x] Hierarquia (Epics, Sub-Work Items, Relações)
- [x] Views e Pages
- [x] Módulos e Cycles Avançados
- [ ] Frontend React completo
- [ ] Integrações (GitHub, Slack)
- [ ] IA para sugestões

## 📄 Licença

MIT License - Sinta-se livre para usar e modificar.

---

**Nota**: Este é um clone educacional do Plane.so para fins de aprendizado.
