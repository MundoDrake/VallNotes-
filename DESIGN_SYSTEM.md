# VallNotes Design System v4

> **REGRA DE OURO**: Toda interface usa **Iconoir**. Emoji é permitido exclusivamente no ícone de personalização de projeto.

---

## Índice
1. [Tokens de Design](#tokens-de-design)
2. [Componentes UI](#componentes-ui)
3. [Ícones](#ícones)
4. [Checklist de Consistência](#checklist-de-consistência)

---

## Tokens de Design

### Cores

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

**Tailwind:** `bg-vn-bg-app`, `bg-vn-bg-card`, `bg-vn-bg-hover`, etc.

#### Texto
```
tx-1: #e2e6f3   (primário — títulos, labels)
tx-2: #8b95b0   (secundário — metadata)
tx-3: #4a5270   (terciário — placeholders)
tx-4: #2c3350   (desabilitado)
```

**Tailwind:** `text-vn-text-1`, `text-vn-text-2`, `text-vn-text-3`, `text-vn-text-4`

#### CTA (Botão Primário)
```
cta:       #1e5ef3   (azul vivo saturado)
cta-hover: #1a52d9
```

**Tailwind:** `bg-vn-cta`, `hover:bg-vn-cta-hover`

#### Status de Work Item
```
backlog:    #4a5270   (círculo tracejado cinza)
todo:       #e2e6f3   (círculo vazio branco)
progress:   #f0a030   (laranja meio preenchido)
done:       #3ecf8e   (verde preenchido com check)
cancelled:  #e55353   (vermelho com X)
```

**Tailwind:** `text-vn-status-backlog`, `bg-vn-status-progress/10`, etc.

#### Prioridade
```
urgent:  #e55353   (vermelho ⚡)
high:    #f97316   (laranja ↑)
medium:  #3b82f6   (azul →)
low:     #22c55e   (verde ↓)
none:    #4a5270   (cinza —)
```

**Tailwind:** `text-vn-priority-urgent`, `bg-vn-priority-high/10`, etc.

---

## Componentes UI

### 1. Button

**Arquivo:** `src/components/ui/Button.tsx`

```tsx
import { Button } from './ui';
import { Plus, FilterList } from 'iconoir-react';

// CTA Primário (azul) - APENAS UM por toolbar/modal
<Button variant="cta">
  <Plus /> Adicionar item
</Button>

// Secundário (fundo escuro)
<Button variant="secondary">
  <FilterList /> Filtros
</Button>

// Ghost (transparente)
<Button variant="ghost">Cancelar</Button>

// Danger
<Button variant="danger">Excluir</Button>

// Ícone apenas
<Button variant="icon" isActive={true}>
  <List />
</Button>
```

**Regras:**
- Altura sempre **30px** (exceto size="sm" = 26px)
- CTA sempre usa ícone à esquerda
- Ícones devem ser do **Iconoir**

---

### 2. ViewTab

**Arquivo:** `src/components/ui/Button.tsx`

```tsx
import { ViewTab } from './ui';

<ViewTab isActive={view === 'list'} title="Lista">
  <List />
</ViewTab>
```

**Regras:**
- Tamanho: **28x28px** (NÃO 30x30px)
- Sem borda quando inativo
- Background `bg-active` quando ativo

---

### 3. StatusIcon

**Arquivo:** `src/components/ui/StatusIcon.tsx`

```tsx
import { StatusIcon } from './ui';

<StatusIcon status="backlog" />
<StatusIcon status="todo" />
<StatusIcon status="in-progress" />
<StatusIcon status="done" showCheckmark={true} />
<StatusIcon status="cancelled" />
```

**Regras:**
- SEMPRE usar círculos, nunca dots simples
- Cada status tem estilo visual específico (tracejado, sólido, gradiente)
- Tamanhos: `sm` (12px) ou `md` (16px)

**Visual:**
- **Backlog**: Círculo tracejado cinza
- **Todo**: Círculo sólido branco vazio
- **In Progress**: Laranja com metade preenchida (conic-gradient)
- **Done**: Verde preenchido com checkmark
- **Cancelled**: Fundo vermelho com X

---

### 4. StatusBadge

**Arquivo:** `src/components/ui/StatusIcon.tsx`

```tsx
import { StatusBadge } from './ui';

<StatusBadge variant="backlog" label="Backlog" />
<StatusBadge variant="in-progress" label="In Progress" />
<StatusBadge variant="done" label="Done" />
<StatusBadge variant="mod-planned" label="Planejado" />
```

**Variants disponíveis:**
- Work Item: `backlog`, `todo`, `in-progress`, `done`, `cancelled`
- Módulo: `mod-planned`, `mod-backlog`, `mod-progress`, `mod-done`

---

### 5. PriorityBadge

**Arquivo:** `src/components/ui/PriorityBadge.tsx`

```tsx
import { PriorityBadge } from './ui';

<PriorityBadge priority="urgent" />
<PriorityBadge priority="high" />
<PriorityBadge priority="medium" />
<PriorityBadge priority="low" />
<PriorityBadge priority="none" showIcon={false} />
```

**Ícones:**
- Urgent: `iconoir-flash` (⚡)
- High: `iconoir-nav-arrow-up` (↑)
- Medium: `iconoir-nav-arrow-right` (→)
- Low: `iconoir-nav-arrow-down` (↓)
- None: `iconoir-minus` (—)

---

### 6. WorkItemId

**Arquivo:** `src/components/ui/WorkItemId.tsx`

```tsx
import { WorkItemId } from './ui';

// Padrão: texto muted sem fundo (para listas)
<WorkItemId id="VALL-42" />

// Chip: com fundo sutil (para detail panels)
<WorkItemId id="VALL-42" variant="chip" />
```

**Regras:**
- Use `variant="inline"` em listas e kanban
- Use `variant="chip"` apenas em modais, breadcrumbs e filtros

---

### 7. PropertyChip

**Arquivo:** `src/components/ui/PropertyChip.tsx`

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

### 8. ProgressCircle

**Arquivo:** `src/components/ui/ProgressCircle.tsx`

```tsx
import { ProgressCircle } from './ui';

<ProgressCircle progress={0} />
<ProgressCircle progress={25} />
<ProgressCircle progress={68} />
<ProgressCircle progress={100} showCheckmark />
```

---

### 9. FilterChip

**Arquivo:** `src/components/ui/FilterChip.tsx`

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

### 10. Toolbar

**Arquivo:** `src/components/ui/Toolbar.tsx`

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

| Contexto | Ícone | Import |
|----------|-------|--------|
| Adicionar | `<Plus />` | `iconoir-react` |
| Filtrar | `<FilterList />` | `iconoir-react` |
| Visualização Lista | `<List />` | `iconoir-react` |
| Visualização Board | `<ViewColumns2 />` | `iconoir-react` |
| Calendário | `<Calendar />` | `iconoir-react` |
| Analytics | `<Activity />` | `iconoir-react` |
| Tabela | `<Table2 />` | `iconoir-react` |
| Configurações | `<Settings />` | `iconoir-react` |
| Busca | `<Search />` | `iconoir-react` |
| Fechar | `<Xmark />` | `iconoir-react` |
| Seta Direita | `<NavArrowRight />` | `iconoir-react` |
| Seta Baixo | `<NavArrowDown />` | `iconoir-react` |
| Lixeira | `<Trash />` | `iconoir-react` |
| Editar | `<EditPencil />` | `iconoir-react` |
| Check | `<Check />` | `iconoir-react` |
| Pasta | `<Folder />` | `iconoir-react` |
| Arquivo | `<Page />` | `iconoir-react` |
| Módulos | `<Group />` | `iconoir-react` |

### Tamanhos de Ícone

- Botões: 14px-16px
- Toolbar: 15px
- Chips: 12px-13px
- Lista/Kanban: 15px

---

## Checklist de Consistência

Antes de commitar, verifique:

- [ ] Usei tokens `vn-*` em todas as cores?
- [ ] Usei Iconoir (não Lucide)?
- [ ] Botões têm 30px de altura?
- [ ] ViewTabs têm 28x28px?
- [ ] IDs de work items estão no formato correto?
- [ ] Status icons são círculos (não dots)?
- [ ] Texto segue hierarquia (tx-1, tx-2, tx-3)?
- [ ] Testei hover/active states?
- [ ] Não usei emojis (exceto no ícone de projeto)?

---

## Mapeamento Lucide → Iconoir

Se você encontrar código antigo usando Lucide, use este mapeamento:

| Lucide | Iconoir |
|--------|---------|
| `Plus` | `Plus` |
| `X` | `Xmark` |
| `ChevronRight` | `NavArrowRight` |
| `ChevronDown` | `NavArrowDown` |
| `ChevronLeft` | `NavArrowLeft` |
| `Folder` | `Folder` |
| `FileText` | `Page` |
| `Loader2` | `Refresh` |
| `AlertCircle` | `WarningCircle` |
| `Settings` | `Settings` |
| `LayoutGrid` | `ViewGrid` |
| `Calendar` | `Calendar` |
| `Search` | `Search` |
| `Trash2` | `Trash` |
| `Pencil` | `EditPencil` |
| `CheckCircle2` | `CheckCircle` |
| `Clock` | `Clock` |
| `MoreHorizontal` | `MoreHoriz` |
| `MoreVertical` | `MoreVert` |
| `Home` | `Home` |
| `Database` | `Db` |
| `Flag` | `Flag` |
| `Check` | `Check` |
| `CheckSquare` | `CheckSquare` |
| `Filter` | `FilterList` |
| `ArrowLeft` | `ArrowLeft` |
| `ArrowRight` | `ArrowRight` |
| `List` | `List` |
| `Table` | `Table` |
| `Layers` | `Group` |
| `SlidersHorizontal` | `ControlSlider` |
| `Paperclip` | `Attachment` |
| `MessageSquare` | `MessageText` |
| `User` | `User` |
| `Bell` | `Bell` |
| `Sun` | `SunLight` |
| `Moon` | `MoonSat` |

---

## Arquivos de Referência

- **Tokens CSS:** `src/index.css`
- **Config Tailwind:** `tailwind.config.js`
- **Componentes UI:** `src/components/ui/`
- **Mapeamento de Ícones:** `src/utils/icon-mapping.ts`
- **Página Visual:** Acesse "Design System" na sidebar do app

---

**DÚVIDAS?** Consulte a página de Design System no app (sidebar → Design System) para ver exemplos visuais interativos de todos os componentes.
