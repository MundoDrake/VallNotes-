import { useState } from 'react';
import { 
  Plus, 
  FilterList, 
  List, 
  ViewColumns2, 
  Calendar, 
  Activity, 
  Table,
  Home,
  EditPencil,
  User,
  Pin,
  Folder,
  MoreHoriz,
  Search,
  Refresh,
  Settings,
  Clock,
  Page,
  Xmark,
  NavArrowRight,
  NavArrowDown,
  Trash,
  Check,
  CheckSquare,
  Attachment,
  Link,
  WarningCircle,
  WarningTriangle,
  Group,
  SunLight,
  Download,
  Bell,
  Minus,
  StatsReport
} from 'iconoir-react';
import { Button } from '../ui/Button';
import { StatusIcon, StatusBadge } from '../ui/StatusIcon';
import { PriorityBadge } from '../ui/PriorityBadge';
import { WorkItemId } from '../ui/WorkItemId';
import { PropertyChip } from '../ui/PropertyChip';
import { ProgressCircle } from '../ui/ProgressCircle';
import { FilterChip } from '../ui/FilterChip';
import { Toolbar, ToolbarSeparator } from '../ui/Toolbar';
import { Card, CardHeader, CardContent } from '../ui/Card';

/**
 * Design System Page
 * 
 * Página visual de referência para todos os componentes do VallNotes.
 * Acesse via sidebar: Design System
 */
export function DesignSystemPage() {
  const [activeView, setActiveView] = useState('list');

  return (
    <div className="h-full overflow-auto bg-vn-bg-app p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        
        {/* Header */}
        <div className="border-b border-vn-border pb-6">
          <h1 className="text-2xl font-semibold text-vn-text-1 mb-2">
            VallNotes Design System v4
          </h1>
          <p className="text-vn-text-2">
            Referência visual completa de componentes, tokens e ícones.
          </p>
          <div className="mt-4 p-4 bg-vn-accent-amber/10 border border-vn-accent-amber/30 rounded-vn-md">
            <p className="text-sm text-vn-accent-amber">
              <strong>Regra de ouro:</strong> Toda interface usa Iconoir. 
              Emoji é permitido exclusivamente no ícone de personalização de projeto.
            </p>
          </div>
        </div>

        {/* Section 01: Buttons */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            01 — Botões
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CTA */}
            <Card>
              <CardHeader title="CTA — Primário" description="Apenas UM por toolbar/modal" />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <Button variant="cta">
                    <Plus /> Adicionar ciclo
                  </Button>
                  <Button variant="cta">
                    <Plus /> Add work item
                  </Button>
                  <Button variant="cta">
                    <Plus /> Novo item
                  </Button>
                </div>
                <div className="text-xs text-vn-text-3 font-mono space-y-1">
                  <p>bg: #1E5EF3 · hover: #1A52D9</p>
                  <p>text: #fff · border: none</p>
                </div>
              </CardContent>
            </Card>

            {/* Secondary */}
            <Card>
              <CardHeader title="Secundário — 'Filtros', 'Exibir'" />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary">
                    <FilterList /> Filtros
                  </Button>
                  <Button variant="secondary">Exibir</Button>
                  <Button variant="secondary">Análises</Button>
                  <Button variant="secondary">Display</Button>
                </div>
                <div className="text-xs text-vn-text-3 font-mono space-y-1">
                  <p>bg: #1A1F2C · border: #252D42</p>
                  <p>text: #9AA0B8</p>
                </div>
              </CardContent>
            </Card>

            {/* Ghost */}
            <Card>
              <CardHeader title="Ghost — Sidebar, Menus" />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <Button variant="ghost">Cancelar</Button>
                  <Button variant="ghost">Descartar</Button>
                  <Button variant="ghost">More Horiz</Button>
                </div>
                <div className="text-xs text-vn-text-3 font-mono space-y-1">
                  <p>bg: transparent</p>
                  <p>hover: var(--bg-hover) · text: var(--tx-3)</p>
                </div>
              </CardContent>
            </Card>

            {/* Icon */}
            <Card>
              <CardHeader title="Ícone — Toolbar Views" />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <button className="vt active">
                    <List />
                  </button>
                  <button className="vt">
                    <ViewColumns2 />
                  </button>
                  <button className="vt">
                    <Calendar />
                  </button>
                  <button className="vt">
                    <Activity />
                  </button>
                  <button className="vt">
                    <Table />
                  </button>
                  <button className="vt">
                    <MoreHoriz />
                  </button>
                </div>
                <div className="text-xs text-vn-text-3 font-mono space-y-1">
                  <p>28x28px · active: var(--bg-active)</p>
                  <p>sem borda quando inativo</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Toolbar Completa */}
          <Card className="mt-6">
            <CardHeader title="Toolbar Completa — Como aparece no app" />
            <CardContent>
              <div className="toolbar rounded-vn-lg">
                <div className="view-tabs">
                  <button className={`vt ${activeView === 'list' ? 'active' : ''}`} onClick={() => setActiveView('list')}>
                    <List />
                  </button>
                  <button className={`vt ${activeView === 'board' ? 'active' : ''}`} onClick={() => setActiveView('board')}>
                    <ViewColumns2 />
                  </button>
                  <button className={`vt ${activeView === 'calendar' ? 'active' : ''}`} onClick={() => setActiveView('calendar')}>
                    <Calendar />
                  </button>
                  <button className={`vt ${activeView === 'analytics' ? 'active' : ''}`} onClick={() => setActiveView('analytics')}>
                    <Activity />
                  </button>
                  <button className={`vt ${activeView === 'table' ? 'active' : ''}`} onClick={() => setActiveView('table')}>
                    <Table />
                  </button>
                </div>
                
                <ToolbarSeparator />
                
                <div className="flex items-center gap-2 ml-auto">
                  <Button variant="secondary">
                    <Settings /> Exibir
                  </Button>
                  <Button variant="secondary">
                    <StatsReport /> Análises
                  </Button>
                  <Button variant="cta">
                    <Plus /> Adicionar item
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 02: Status Icons */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            02 — Status de Work Item
          </h2>
          
          <div className="p-4 bg-vn-accent-amber/10 border border-vn-accent-amber/30 rounded-vn-md mb-6">
            <p className="text-sm text-vn-accent-amber">
              <strong>Correção visual:</strong> o Plane não usa dots simples — usa ícones circulares com estilos distintos.
              <strong> Backlog</strong> = círculo tracejado cinza.
              <strong> Todo</strong> = círculo sólido branco vazio.
              <strong> In Progress</strong> = laranja com metade preenchida (conic-gradient).
              <strong> Done</strong> = preenchido verde sólido.
              <strong> Cancelled</strong> = fundo vermelho com X.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Isolados */}
            <Card>
              <CardHeader title="Ícones de Estado Isolados" />
              <CardContent>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex flex-col items-center gap-2">
                    <StatusIcon status="backlog" />
                    <span className="text-xs text-vn-text-3">Backlog</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <StatusIcon status="todo" />
                    <span className="text-xs text-vn-text-3">Todo</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <StatusIcon status="in-progress" />
                    <span className="text-xs text-vn-text-3">In Progress</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <StatusIcon status="done" showCheckmark />
                    <span className="text-xs text-vn-text-3">Done</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <StatusIcon status="cancelled" />
                    <span className="text-xs text-vn-text-3">Cancelled</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Com Label */}
            <Card>
              <CardHeader title="Badges de Estado (com Label)" />
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <StatusBadge variant="backlog" label="Backlog" />
                  <StatusBadge variant="todo" label="Todo" />
                  <StatusBadge variant="in-progress" label="In Progress" />
                  <StatusBadge variant="done" label="Done" />
                  <StatusBadge variant="cancelled" label="Cancelled" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Section 03: Priorities */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            03 — Prioridade
          </h2>
          
          <div className="p-4 bg-vn-accent-amber/10 border border-vn-accent-amber/30 rounded-vn-md mb-6">
            <p className="text-sm text-vn-accent-amber">
              <strong>Low = verde</strong> (barra verde no gráfico).
              <strong> High = laranja</strong> (barra laranja).
              Corrigido do design anterior onde Low era azul.
            </p>
          </div>

          <Card>
            <CardHeader title="Prioridade (Gráfico de Barras)" />
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <PriorityBadge priority="urgent" />
                <PriorityBadge priority="high" />
                <PriorityBadge priority="medium" />
                <PriorityBadge priority="low" />
                <PriorityBadge priority="none" />
              </div>
              
              <div className="mt-6 pt-6 border-t border-vn-border">
                <h4 className="text-sm font-medium text-vn-text-2 mb-3">Sem ícone:</h4>
                <div className="flex flex-wrap gap-3">
                  <PriorityBadge priority="urgent" showIcon={false} />
                  <PriorityBadge priority="high" showIcon={false} />
                  <PriorityBadge priority="medium" showIcon={false} />
                  <PriorityBadge priority="low" showIcon={false} />
                  <PriorityBadge priority="none" showIcon={false} />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 04: Module Status */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            04 — Status de Módulo
          </h2>

          <Card>
            <CardHeader title="Status de Módulo (Planejado, Backlog, Em Andamento, Concluído)" />
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <StatusBadge variant="mod-planned" label="Planejado" />
                <StatusBadge variant="mod-backlog" label="Backlog" />
                <StatusBadge variant="mod-progress" label="Em Andamento" />
                <StatusBadge variant="mod-done" label="Concluído" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 05: Work Item ID */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            05 — Work Item ID
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Inline (para listas e kanban)" description="Texto muted sem fundo" />
              <CardContent>
                <div className="flex flex-wrap gap-6">
                  <div className="flex items-center gap-2">
                    <WorkItemId id="VALL-4" />
                    <span className="text-sm text-vn-text-2">Create and assign Work Items</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <WorkItemId id="VALL-12" />
                    <span className="text-sm text-vn-text-2">Implementar autenticação OAuth</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Chip (para modais, breadcrumbs e filtros)" description="Com fundo sutil" />
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <WorkItemId id="VALL-42" variant="chip" />
                  <WorkItemId id="PROJ-123" variant="chip" />
                  <WorkItemId id="VALL-99" variant="chip" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Section 06: Property Chips */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            06 — Property Chips
          </h2>

          <Card>
            <CardHeader title="Property Chips — Criar Item" />
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <PropertyChip 
                  icon={<StatusIcon status="backlog" size="sm" />}
                  label="Status"
                  value="Backlog"
                />
                <PropertyChip 
                  icon={<PriorityBadge priority="none" showIcon={false} />}
                  label="Priority"
                  value="None"
                />
                <PropertyChip 
                  icon={<User className="w-3.5 h-3.5" />}
                  label="Responsáveis"
                />
                <PropertyChip 
                  icon={<Page className="w-3.5 h-3.5" />}
                  label="Etiquetas"
                />
                <PropertyChip 
                  icon={<Calendar className="w-3.5 h-3.5" />}
                  label="Data de início"
                />
                <PropertyChip 
                  icon={<Calendar className="w-3.5 h-3.5" />}
                  label="Data de vencimento"
                />
                <PropertyChip 
                  icon={<Refresh className="w-3.5 h-3.5" />}
                  label="Ciclo"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 07: Progress Circle */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            07 — Progress Circle
          </h2>

          <Card>
            <CardHeader title="Progress Circle (tamanho padrão: 28px)" />
            <CardContent>
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex flex-col items-center gap-2">
                  <ProgressCircle progress={0} />
                  <span className="text-xs text-vn-text-3">0%</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <ProgressCircle progress={25} />
                  <span className="text-xs text-vn-text-3">25%</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <ProgressCircle progress={68} />
                  <span className="text-xs text-vn-text-3">68%</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <ProgressCircle progress={100} />
                  <span className="text-xs text-vn-text-3">100%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 08: Filter Chips */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            08 — Filter Chips
          </h2>

          <Card>
            <CardHeader title="Filter Chips Ativas" />
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <FilterChip 
                  field="Priority"
                  operator="is"
                  value={<PriorityBadge priority="urgent" />}
                  onRemove={() => {}}
                />
                <FilterChip 
                  field="Status"
                  operator="is"
                  value="In Progress"
                  onRemove={() => {}}
                />
                <FilterChip 
                  field="Assignee"
                  operator="is"
                  value="John Doe"
                  onRemove={() => {}}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 09: Modal Example */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            09 — Modal de Criar Item
          </h2>

          <Card>
            <CardContent className="p-6">
              <div className="modal max-w-[560px] mx-auto">
                <div className="p-4 pb-2 border-b border-vn-border-subtle">
                  <div className="text-[15px] font-semibold text-vn-text-1">
                    Criar novo item de trabalho
                  </div>
                </div>
                
                <div className="p-2.5 px-5">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-vn-status-done"></div>
                    <span className="text-sm text-vn-text-2">Vall Strategy</span>
                  </div>
                </div>
                
                <input 
                  className="w-full px-5 py-2 bg-transparent border-none outline-none text-[15px] font-semibold text-vn-text-1 placeholder:text-vn-text-3"
                  placeholder="Título"
                  readOnly
                />
                
                <textarea 
                  className="w-full px-5 py-2 bg-transparent border-none outline-none text-sm text-vn-text-2 placeholder:text-vn-text-3 min-h-[100px] resize-none"
                  placeholder="Clique para adicionar descrição"
                  readOnly
                />
                
                <div className="flex flex-wrap gap-1.5 p-3 px-5 border-t border-vn-border-subtle">
                  <PropertyChip icon={<StatusIcon status="backlog" size="sm" />} label="Status" value="Backlog" />
                  <PropertyChip icon={<Minus className="w-3.5 h-3.5" />} label="Priority" value="None" />
                  <PropertyChip icon={<User className="w-3.5 h-3.5" />} label="Responsáveis" />
                  <PropertyChip icon={<Page className="w-3.5 h-3.5" />} label="Etiquetas" />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 10: Sidebar */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            10 — Sidebar
          </h2>

          <Card>
            <CardHeader title="Regras do Sidebar" />
            <CardContent>
              <div className="space-y-4">
                <div className="sb-item">
                  <span className="sb-icon">
                    <Home />
                  </span>
                  <span className="flex-1 text-[13px] text-vn-text-2">Página inicial</span>
                </div>
                <div className="sb-item active">
                  <span className="sb-icon">
                    <EditPencil />
                  </span>
                  <span className="flex-1 text-[13px] text-vn-text-1">Rascunhos</span>
                </div>
                <div className="sb-item">
                  <span className="sb-icon">
                    <User />
                  </span>
                  <span className="flex-1 text-[13px] text-vn-text-2">Seu trabalho</span>
                </div>
                <div className="sb-item">
                  <span className="sb-icon">
                    <Pin />
                  </span>
                  <span className="flex-1 text-[13px] text-vn-text-2">Stickies</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-vn-border">
                <h4 className="sb-section mb-2">Projetos</h4>
                <div className="sb-item active">
                  <span className="text-[14px] w-[18px] text-center flex-shrink-0">✨</span>
                  <span className="flex-1 text-[13px] text-vn-text-1 font-medium">Vall Strategy</span>
                </div>
                <div className="sb-sub">
                  <div className="sb-item">
                    <span className="sb-icon">
                      <List />
                    </span>
                    <span className="flex-1 text-[12px] text-vn-text-2">Itens</span>
                  </div>
                  <div className="sb-item active">
                    <span className="sb-icon">
                      <Refresh />
                    </span>
                    <span className="flex-1 text-[12px] text-vn-text-1">Ciclos</span>
                  </div>
                  <div className="sb-item">
                    <span className="sb-icon">
                      <Group />
                    </span>
                    <span className="flex-1 text-[12px] text-vn-text-2">Módulos</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Section 11: Icon Catalog */}
        <section>
          <h2 className="text-lg font-semibold text-vn-text-1 mb-6 pb-2 border-b border-vn-border">
            11 — Catálogo de Ícones Iconoir
          </h2>

          <div className="p-4 bg-vn-accent-amber/10 border border-vn-accent-amber/30 rounded-vn-md mb-6">
            <p className="text-sm text-vn-accent-amber">
              <strong>Regra de ouro:</strong> toda interface usa <code>iconoir-*</code>. 
              Emoji é permitido <strong>exclusivamente</strong> no ícone de personalização de projeto 
              (o campo de emoji do projeto na criação/edição). Em todo o resto — nav, toolbar, botões, 
              badges, status — somente Iconoir.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { icon: <Home />, name: 'iconoir-home', label: 'Página inicial' },
              { icon: <EditPencil />, name: 'iconoir-edit-pencil', label: 'Rascunhos' },
              { icon: <User />, name: 'iconoir-user', label: 'Seu trabalho' },
              { icon: <Pin />, name: 'iconoir-pin', label: 'Stickies' },
              { icon: <Folder />, name: 'iconoir-folder', label: 'Projetos (nav)' },
              { icon: <MoreHoriz />, name: 'iconoir-more-horiz', label: 'More / ···' },
              { icon: <List />, name: 'iconoir-list', label: 'View: Lista / Itens' },
              { icon: <ViewColumns2 />, name: 'iconoir-view-columns-2', label: 'View: Kanban' },
              { icon: <Calendar />, name: 'iconoir-calendar', label: 'View: Calendário' },
              { icon: <Activity />, name: 'iconoir-activity', label: 'View: Gantt' },
              { icon: <Table />, name: 'iconoir-table-2-columns', label: 'View: Planilha' },
              { icon: <Refresh />, name: 'iconoir-refresh', label: 'Ciclos' },
              { icon: <Group />, name: 'iconoir-group', label: 'Módulos' },
              { icon: <Page />, name: 'iconoir-page', label: 'Páginas' },
              { icon: <Plus />, name: 'iconoir-plus', label: 'Criar / Adicionar' },
              { icon: <Search />, name: 'iconoir-search', label: 'Buscar' },
              { icon: <FilterList />, name: 'iconoir-filter-list', label: 'Filtros' },
              { icon: <Settings />, name: 'iconoir-settings', label: 'Exibir / Config' },
              { icon: <StatsReport />, name: 'iconoir-stats-report', label: 'Análises / Analytics' },
              { icon: <Bell />, name: 'iconoir-bell', label: 'Notificações' },
              { icon: <Check />, name: 'iconoir-check', label: 'Confirmar' },
              { icon: <Xmark />, name: 'iconoir-xmark', label: 'Fechar / Cancelar' },
              { icon: <NavArrowRight />, name: 'iconoir-nav-arrow-right', label: 'Expandir / Navegar' },
              { icon: <NavArrowDown />, name: 'iconoir-nav-arrow-down', label: 'Chevron dropdown' },
              { icon: <MoreHoriz />, name: 'iconoir-more-horiz', label: 'Menu de contexto' },
              { icon: <Link />, name: 'iconoir-link', label: 'Adicionar link' },
              { icon: <Attachment />, name: 'iconoir-attachment', label: 'Anexar' },
              { icon: <CheckSquare />, name: 'iconoir-check-square', label: 'Checklist' },
              { icon: <Pin />, name: 'iconoir-pin', label: 'Prioridade' },
              { icon: <Clock />, name: 'iconoir-clock', label: 'Due date' },
              { icon: <Trash />, name: 'iconoir-trash', label: 'Excluir' },
              { icon: <Refresh />, name: 'iconoir-refresh', label: 'Atualizar' },
              { icon: <WarningCircle />, name: 'iconoir-warning-circle', label: 'Alerta' },
              { icon: <WarningTriangle />, name: 'iconoir-warning-triangle', label: 'Aviso' },
              { icon: <SunLight />, name: 'iconoir-sun-light', label: 'Tema claro' },
              { icon: <Refresh />, name: 'iconoir-refresh', label: 'Tema escuro' },
              { icon: <Download />, name: 'iconoir-download', label: 'Download' },
              { icon: <Folder />, name: 'iconoir-folder', label: 'Database' },
            ].map((item, idx) => (
              <div key={idx} className="flex flex-col items-center p-3 bg-vn-bg-card border border-vn-border rounded-vn-md hover:border-vn-border-strong transition-colors">
                <div className="text-vn-text-2 mb-2">
                  {item.icon}
                </div>
                <code className="text-[10px] text-vn-text-3 font-mono mb-1">{item.name}</code>
                <span className="text-[11px] text-vn-text-2 text-center leading-tight">{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="pt-8 border-t border-vn-border text-center">
          <p className="text-sm text-vn-text-3">
            VallNotes Design System v4 · {new Date().getFullYear()}
          </p>
          <p className="text-xs text-vn-text-4 mt-1">
            SEMPRE use Iconoir. NUNCA use Lucide.
          </p>
        </footer>

      </div>
    </div>
  );
}
