/**
 * VallNotes Icon Migration Map
 * 
 * Mapeamento completo de ícones Lucide React → Iconoir
 * Última atualização: 2026-02-18
 * 
 * REGRA: SEMPRE usar Iconoir. NUNCA usar Lucide.
 */

export const iconMapping: Record<string, string> = {
  // Navegação e Layout
  'Menu': 'iconoir-menu',
  'PanelLeftClose': 'iconoir-sidebar-collapse',
  'SplitSquareHorizontal': 'iconoir-split-horizontal',
  'LayoutTemplate': 'iconoir-layout-grid',
  'Home': 'iconoir-home',
  'ArrowLeft': 'iconoir-arrow-left',
  'ArrowRight': 'iconoir-arrow-right',
  
  // Setas e Direção
  'ChevronRight': 'iconoir-nav-arrow-right',
  'ChevronDown': 'iconoir-nav-arrow-down',
  'ChevronLeft': 'iconoir-nav-arrow-left',
  'ChevronUp': 'iconoir-nav-arrow-up',
  'ArrowUpDown': 'iconoir-sort',
  
  // Ações Básicas
  'Plus': 'iconoir-plus',
  'X': 'iconoir-xmark',
  'Check': 'iconoir-check',
  'CheckCircle2': 'iconoir-check-circle',
  'CheckSquare': 'iconoir-check-square',
  'XCircle': 'iconoir-xmark-circle',
  'Trash2': 'iconoir-trash',
  'Pencil': 'iconoir-edit-pencil',
  'Edit3': 'iconoir-edit-pencil',
  'Search': 'iconoir-search',
  'Settings': 'iconoir-settings',
  'Filter': 'iconoir-filter-list',
  'SlidersHorizontal': 'iconoir-sliders',
  
  // Visualização
  'List': 'iconoir-list',
  'LayoutGrid': 'iconoir-view-grid',
  'Table': 'iconoir-table-2-columns',
  'Calendar': 'iconoir-calendar',
  'GanttChart': 'iconoir-timeline',
  'Activity': 'iconoir-activity',
  
  // Pastas e Arquivos
  'Folder': 'iconoir-folder',
  'FolderOpen': 'iconoir-open-book',
  'FolderPlus': 'iconoir-add-folder',
  'FileText': 'iconoir-file',
  'FilePlus': 'iconoir-add-page',
  'Box': 'iconoir-box',
  'Database': 'iconoir-db',
  'Layers': 'iconoir-layers',
  
  // Comunicação
  'Bell': 'iconoir-bell',
  'MessageSquare': 'iconoir-message-text',
  'Link2': 'iconoir-link',
  'Paperclip': 'iconoir-attachment',
  'GitBranch': 'iconoir-git-branch',
  
  // Status e Alertas
  'AlertCircle': 'iconoir-warning-circle',
  'AlertTriangle': 'iconoir-warning-triangle',
  'CircleDashed': 'iconoir-circle-dashed',
  'Circle': 'iconoir-circle',
  'CircleDot': 'iconoir-dot-circle',
  'Flag': 'iconoir-flag',
  'Clock': 'iconoir-clock',
  
  // Usuários
  'User': 'iconoir-user',
  'UserPlus': 'iconoir-user-plus',
  
  // Misc
  'MoreHorizontal': 'iconoir-more-horiz',
  'MoreVertical': 'iconoir-more-vert',
  'Star': 'iconoir-star',
  'Download': 'iconoir-download',
  'Move': 'iconoir-move',
  'RefreshCw': 'iconoir-refresh',
  'Loader2': 'iconoir-refresh',
  'Sun': 'iconoir-sun-light',
  'Moon': 'iconoir-moon',
  'Pin': 'iconoir-pin',
  'Library': 'iconoir-library',
  'ClipboardPaste': 'iconoir-clipboard',
  'AlignLeft': 'iconoir-align-left',
  'Hash': 'iconoir-hashtag',
  'Timer': 'iconoir-timer',
  'SortDown': 'iconoir-sort-down',
  'Page': 'iconoir-page',
  
  // Status de Work Item (custom)
  'StatusBacklog': 'si-backlog',
  'StatusTodo': 'si-todo',
  'StatusProgress': 'si-progress',
  'StatusDone': 'si-done',
  'StatusCancelled': 'si-cancelled',
};

/**
 * Retorna o nome da classe Iconoir equivalente ao ícone Lucide
 */
export function getIconoirClass(lucideName: string): string {
  return iconMapping[lucideName] || 'iconoir-question-mark';
}

/**
 * Verifica se um ícone Lucide tem equivalente Iconoir
 */
export function hasIconoirEquivalent(lucideName: string): boolean {
  return lucideName in iconMapping;
}

/**
 * Lista todos os ícones que ainda precisam de migração em um arquivo
 */
export function findUnmappedIcons(content: string): string[] {
  const lucideImports = content.match(/from ['"]lucide-react['"]/g);
  if (!lucideImports) return [];
  
  const imports = content.match(/import\s+{([^}]+)}\s+from\s+['"]lucide-react['"]/);
  if (!imports) return [];
  
  const icons = imports[1].split(',').map(i => i.trim().split(' as ')[0].trim());
  return icons.filter(icon => !hasIconoirEquivalent(icon));
}
