# VallNotes Design System v3

> **IMPORTANTE**: TODOS os agentes DEVEM consultar este arquivo antes de criar novas features ou componentes. Não pule este arquivo.

## Índice
1. [Visão Geral](#visão-geral)
2. [Tokens de Design](#tokens-de-design)
3. [Componentes UI](#componentes-ui)
4. [Ícones](#ícones)
5. [Exemplos de Uso](#exemplos-de-uso)
6. [Regras de Consistência](#regras-de-consistência)

---

## Visão Geral

O VallNotes segue o design system baseado no **Plane.so** com tema escuro moderno. Todas as cores, espaçamentos e componentes estão padronizados para manter consistência visual.

### Stack Tecnológico
- **Framework**: React + TypeScript
- **Estilização**: Tailwind CSS
- **Ícones**: Iconoir (NÃO use Lucide)
- **Fontes**: Geist (sans), Geist Mono (mono)

---

## Tokens de Design

### Cores (OBRIGATÓRIO usar estas)

#### Superfície
```
bg-app:      #0d0f14   (fundo global do app)
bg-sidebar:  #0f1117   (sidebar)
bg-canvas:   #111318   (área de conteúdo principal)
bg-card:     #161a22   (cards, modais, painéis)
bg-hover:    #1c2030   (hover de itens)
bg-active:   #1e2535   (item selecionado)
bg-input:    #13161e   (inputs e text areas)
```

#### Texto
```
tx-1: #e2e6f3   (primário — títulos, labels)
tx-2: #8b95b0   (secundário — metadata)
tx-3: #4a5270   (terciário — placeholders)
tx-4: #2c3350   (desabilitado)
```

#### CTA (Botão Primário)
```
cta:       #1e5ef3   (azul vivo saturado)
cta-hover: #1a52d9
```

#### Status de Work Item
```
backlog:    #4a5270   (círculo tracejado cinza)
todo:       #e2e6f3   (círculo vazio branco)
progress:   #f0a030   (laranja meio preenchido)
done:       #3ecf8e   (verde preenchido com check)
cancelled:  #e55353   (vermelho com X)
```

#### Prioridade
```
urgent:  #e55353   (vermelho ⚡)
high:    #f97316   (laranja ↑)
medium:  #3b82f6   (azul →)
low:     #22c55e   (verde ↓)
none:    #4a5270   (cinza —)
```

### Tailwind Classes

Use sempre os tokens do tailwind com prefixo `vn-`:

```tsx
// Cores de fundo
bg-vn-bg-app
bg-vn-bg-card
bg-vn-bg-hover

// Cores de texto
text-vn-text-1
text-vn-text-2
text-vn-text-3

// Cores de status
text-vn-status-done
bg-vn-status-progress/10
border-vn-priority-urgent

// Cores de prioridade
text-vn-priority-high
bg-vn-priority-medium/10
```

---

## Componentes UI

### 1. Button

**Arquivo**: `src/components/ui/Button.tsx`

```tsx
import { Button } from './ui';
import { Plus, Filter } from 'iconoir-react';

// CTA Primário (azul)
<Button variant="cta">
  <Plus /> Adicionar item
</Button>

// Secundário (fundo escuro)
<Button variant="secondary">
  <Filter /> Filtros
</Button>

// Ghost (transparente)
<Button variant="ghost">Cancelar</Button>

// Ícone apenas
<Button variant="icon" isActive={true}>
  <List />
</Button>

// Danger
<Button variant="danger">Excluir</Button>
```

**Regras**:
- Altura sempre **30px** (exceto size="sm" = 26px)
- CTA sempre usa ícone à esquerda
- Ícones devem ser do **Iconoir**

---

### 2. StatusIcon

**Arquivo**: `src/components/ui/StatusIcon.tsx`

```tsx
import { StatusIcon } from './ui';

<StatusIcon status="backlog" />
<StatusIcon status="todo" />
<StatusIcon status="in-progress" />
<StatusIcon status="done" showCheckmark={true} />
<StatusIcon status="cancelled" />
```

**Regras**:
- SEMPRE usar círculos, nunca dots simples
- Cada status tem estilo visual específico (tracejado, sólido, gradiente)
- Tamanhos: `sm` (12px) ou `md` (16px)

---

### 3. Badge

**Arquivo**: `src/components/ui/Badge.tsx`

```tsx
import { Badge } from './ui';
import { StatusIcon } from './ui';

// Status de Work Item
<Badge variant="backlog"><StatusIcon status="backlog" size="sm" /> Backlog</Badge>
<Badge variant="in-progress"><StatusIcon status="in-progress" size="sm" /> In Progress</Badge>
<Badge variant="done"><StatusIcon status="done" size="sm" /> Done</Badge>

// Status de Módulo
<Badge variant="mod-planejado">Planejado</Badge>
<Badge variant="mod-andamento">Em Andamento</Badge>

// Prioridade
<Badge variant="priority-high">High</Badge>
<Badge variant="priority-urgent">Urgent</Badge>
```

---

### 4. PriorityBadge

**Arquivo**: `src/components/ui/PriorityBadge.tsx`

```tsx
import { PriorityBadge } from './ui';

<PriorityBadge priority="urgent" />
<PriorityBadge priority="high" />
<PriorityBadge priority="medium" />
<PriorityBadge priority="low" />
<PriorityBadge priority="none" showIcon={false} />
```

---

### 5. WorkItemId

**Arquivo**: `src/components/ui/WorkItemId.tsx`

```tsx
import { WorkItemId } from './ui';

// Padrão: texto muted sem fundo (para listas)
<WorkItemId id="VALL-42" />

// Chip: com fundo sutil (para detail panels)
<WorkItemId id="VALL-42" variant="chip" />
```

**Regras**:
- Use `variant="inline"` em listas e kanban
- Use `variant="chip"` apenas em modais, breadcrumbs e filtros

---

### 6. PropertyChip

**Arquivo**: `src/components/ui/PropertyChip.tsx`

```tsx
import { PropertyChip } from './ui';
import { StatusIcon } from './ui';

<PropertyChip 
  icon={<StatusIcon status="backlog" size="sm" />}
  label="Status"
  value="Backlog"
/>

<PropertyChip 
  icon="⚙"
  label="Priority"
  value="High"
  isRemovable
  onRemove={() => {}}
/>
```

---

### 7. ProgressCircle

**Arquivo**: `src/components/ui/ProgressCircle.tsx`

```tsx
import { ProgressCircle } from './ui';

<ProgressCircle progress={0} />
<ProgressCircle progress={25} />
<ProgressCircle progress={68} />
<ProgressCircle progress={100} showCheckmark />
```

---

### 8. FilterChip

**Arquivo**: `src/components/ui/FilterChip.tsx`

```tsx
import { FilterChip } from './ui';
import { PriorityBadge } from './ui';

<FilterChip 
  field="Priority"
  value={<PriorityBadge priority="urgent" />}
  onRemove={() => removeFilter()}
/>

<FilterChip 
  field="Status"
  operator="is"
  value="In Progress"
  onRemove={() => removeFilter()}
/>
```

---

### 9. Toolbar

**Arquivo**: `src/components/ui/Toolbar.tsx`

```tsx
import { Toolbar, ViewTab, ToolbarIconButton, ToolbarSeparator } from './ui';
import { List, ViewColumns2, Calendar, Activity, Table2, FilterList } from 'iconoir-react';

<Toolbar
  left={
    <>
      <ViewTab isActive={view === 'list'} icon={<List />} />
      <ViewTab isActive={view === 'board'} icon={<ViewColumns2 />} />
      <ViewTab isActive={view === 'calendar'} icon={<Calendar />} />
      <ViewTab isActive={view === 'analytics'} icon={<Activity />} />
      <ViewTab isActive={view === 'table'} icon={<Table2 />} />
    </>
  }
  right={
    <>
      <ToolbarIconButton icon={<FilterList />} />
      <ToolbarSeparator />
      <Button variant="cta" size="sm">
        <Plus /> Adicionar item
      </Button>
    </>
  }
/>
```

---

## Ícones

**OBRIGATÓRIO usar Iconoir** (não Lucide!)

```tsx
import { Plus, FilterList, List, ViewColumns2, Calendar, Activity, Table2 } from 'iconoir-react';
```

### Ícones Comuns

| Contexto | Ícone |
|----------|-------|
| Adicionar | `<Plus />` |
| Filtrar | `<FilterList />` |
| Visualização Lista | `<List />` |
| Visualização Board | `<ViewColumns2 />` |
| Calendário | `<Calendar />` |
| Analytics | `<Activity />` |
| Tabela | `<Table2 />` |
| Configurações | `<Settings />` |
| Busca | `<Search />` |
| Fechar | `<Xmark />` |

### Tamanhos de Ícone

- Botões: 14px-16px
- Toolbar: 15px
- Chips: 12px-13px
- Lista/Kanban: 15px

---

## Exemplos de Uso

### Work Item Row (Lista)

```tsx
<div className="vn-wi-row">
  <WorkItemId id="VALL-4" />
  <StatusIcon status="in-progress" />
  <span className="flex-1 text-[13px] text-vn-text-1 truncate">
    Create and assign Work Items
  </span>
  <div className="flex items-center gap-1.5 flex-shrink-0">
    <PriorityBadge priority="high" size="sm" />
    <div className="w-5 h-5 rounded-full bg-vn-accent-blue/20 text-vn-accent-blue flex items-center justify-center text-[9px] font-semibold">
      VN
    </div>
  </div>
</div>
```

### Kanban Card

```tsx
<div className="vn-kcard">
  <div className="text-[13px] text-vn-text-1 mb-2 leading-snug">
    Implementar autenticação OAuth
  </div>
  <div className="flex items-center justify-between">
    <WorkItemId id="VALL-12" />
    <div className="flex items-center gap-1.5">
      <PriorityBadge priority="high" size="sm" />
    </div>
  </div>
</div>
```

### Modal de Criar Item

```tsx
<div className="vn-modal max-w-[560px]">
  <div className="p-4 pb-2 border-b border-vn-border-subtle">
    <div className="text-[15px] font-semibold text-vn-text-1">
      Criar novo item de trabalho
    </div>
  </div>
  
  <div className="p-2.5 px-5">
    <PropertyChip 
      icon={<div className="w-2 h-2 rounded-full bg-vn-status-done" />}
      label="Vall Strategy"
    />
  </div>
  
  <input 
    className="vn-input-title"
    placeholder="Título"
  />
  
  <textarea 
    className="vn-input-desc"
    placeholder="Clique para adicionar descrição"
  />
  
  <div className="flex flex-wrap gap-1.5 p-3 px-5 border-t border-vn-border-subtle">
    <PropertyChip icon={<StatusIcon status="backlog" size="sm" />} label="Status" value="Backlog" />
    <PropertyChip icon="⚙" label="Priority" value="None" />
    <PropertyChip icon="👤" label="Responsáveis" />
    <PropertyChip icon="🏷" label="Etiquetas" />
  </div>
</div>
```

### Sidebar Item

```tsx
<div className="vn-sidebar-item">
  <span className="text-[13px] w-[18px] text-center flex-shrink-0">
    <Home />
  </span>
  <span className="flex-1">Dashboard</span>
</div>
```

---

## Regras de Consistência

### 1. Cores
- **NUNCA** use cores hardcoded (ex: `#ffffff`, `#000000`)
- **SEMPRE** use tokens: `bg-vn-bg-app`, `text-vn-text-1`, etc.

### 2. Espaçamento
- Grid base: 4px
- Gap padrão: 8px (gap-2)
- Padding padrão: 16px (p-4)

### 3. Tipografia
- Fonte: `font-sans` (Geist)
- Mono: `font-mono` (Geist Mono)
- Tamanho base: 13px
- Títulos: 15px
- Metadata: 11px

### 4. Bordas
- Padrão: `border-vn-border`
- Subtle: `border-vn-border-subtle`
- Radius: `rounded-vn-md` (6px)

### 5. Altura de Botões
- Padrão: **30px** (h-[30px])
- Small: **26px** (size="sm")

### 6. Ícones
- **SEMPRE** Iconoir (NÃO Lucide)
- Tamanho padrão em botões: 14-15px

### 7. Estados
- Hover: `hover:bg-vn-bg-hover`
- Active/Selected: `bg-vn-bg-active`
- Disabled: `opacity-50` + `pointer-events-none`

### 8. Work Item IDs
- Formato: `VALL-1`, `PROJ-42`
- Fonte: mono
- Cor: `text-vn-id-color` (sem fundo em listas)

---

## Checklist Antes de Commitar

- [ ] Usei tokens `vn-*` em todas as cores?
- [ ] Usei Iconoir (não Lucide)?
- [ ] Botões têm 30px de altura?
- [ ] IDs de work items estão no formato correto?
- [ ] Status icons são círculos (não dots)?
- [ ] Texto segue hierarquia (tx-1, tx-2, tx-3)?
- [ ] Testei hover/active states?

---

## Arquivos de Referência

- Design System HTML: `vallnotes-design-system-v3_1.html`
- Config Tailwind: `tailwind.config.js`
- Estilos Base: `src/index.css`
- Componentes UI: `src/components/ui/`

---

**DÚVIDAS?** Consulte o arquivo `vallnotes-design-system-v3_1.html` no navegador para ver exemplos visuais de todos os componentes.
