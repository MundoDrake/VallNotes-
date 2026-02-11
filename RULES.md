# Regras do Projeto - NotionMD

## Regra de Criação de Itens

**Princípio fundamental:** Toda criação de itens (pastas, notas, e futuros tipos) deve seguir o padrão:

1. **Criar com nome padrão** (ex: "Nova pasta", "Nova Nota")
2. **Iniciar modo rename automaticamente** com o nome selecionado
3. **Usuário digita o nome desejado** e pressiona Enter
4. **Se cancelar (Esc)**, o item é deletado (se era novo)

### Implementação

#### Criação de Pastas
- Nome padrão: "Nova pasta", "Nova pasta (1)", "Nova pasta (2)"...
- Garantir nome único antes de criar
- Após criação: modo rename ativo com texto selecionado
- API: `createFolderWithRename(workspaceId, parentPath)`

#### Criação de Notas
- Nome padrão: "Nova Nota", "Nova Nota (1)", "Nova Nota (2)"...
- Garantir nome único antes de criar
- Após criação: abre automaticamente no editor + modo rename
- API: `createNoteWithRenameAndOpen(workspaceId, parentPath)`

#### API da Store
```typescript
// Criar pasta com rename automático
createFolderWithRename(workspaceId: string, parentPath: string | null): Promise<string>

// Criar nota com rename automático e abrir no editor
createNoteWithRenameAndOpen(workspaceId: string, parentPath: string | null): Promise<void>

// Estado de renome global
renamingItem: {
  path: string;
  type: 'folder' | 'file';
  isNew: boolean;
  suggestedName: string;
} | null
```

## Navegação

### Clique em Pasta
- **Clique único no nome**: Navega para dentro da pasta (modo Explorer)
- **Seta (Chevron)**: Expande/colapsa a árvore na sidebar (apenas visual)
- **Duplo clique no nome**: Inicia renome

### Tipos de Visualização

#### Pasta Comum (sem .folder-config.json)
- Abre no **FolderExplorer** (visualização em grid de ícones)
- Mostra: breadcrumbs, botão voltar, lista de arquivos/pastas
- Permite: navegar, criar, renomear, deletar

#### Pasta Database (com .folder-config.json)
- Abre direto no **ProjectDashboard** (modo Tabela/Kanban)
- Mostra: visualização em tabela ou kanban das notas
- Permite: editar propriedades, arrastar cards, etc.

### Breadcrumbs
- Mostram hierarquia completa: Workspace > Pasta > Subpasta
- Itens clicáveis navegam para aquele nível
- Item atual (último) não é clicável

### Botões de Ação
- **Voltar (seta para cima)**: Volta para pasta pai
- **Criar Database**: Converte pasta comum em Database (adiciona .folder-config.json)
- **Ver como Arquivos**: Volta do modo Database para modo Explorer

## Fluxo de Navegação

### Navegar para uma Pasta
1. Usuário clica na pasta na sidebar
2. Sistema verifica se tem `.folder-config.json`
3. **Se SIM**: Abre `ProjectDashboard` (modo Database)
4. **Se NÃO**: Abre `FolderExplorer` (modo Explorer)
5. Atualiza breadcrumbs no header

### Criar Nova Pasta
1. Usuário clica "Nova Pasta" no menu
2. Sistema cria pasta com nome "Nova pasta" (ou variação se existir)
3. Inicia modo rename automaticamente (texto selecionado)
4. Usuário digita nome e pressiona Enter
5. Pasta criada e visível na sidebar (expandida)

### Criar Nova Nota
1. Usuário clica "Nova Nota" no menu
2. Sistema cria nota com nome "Nova Nota" (ou variação se existir)
3. Abre nota no editor automaticamente
4. Inicia modo rename no sidebar (texto selecionado)
5. Usuário pode digitar novo nome ou começar a escrever a nota

## Atalhos de Teclado

- **Enter**: Confirmar renome
- **Escape**: Cancelar renome (deleta se era item novo)
- **Duplo clique**: Iniciar renome
- **Ctrl/Cmd + B**: Toggle sidebar

## NÃO Implementar

- **NÃO interceptar Backspace** para navegação (frustra usuários editando texto)
- **NÃO usar popups** (prompt/alert) para criação de itens
- **NÃO exigir confirmação** antes de criar (após renome é suficiente)

## Estrutura de Componentes

```
src/
├── components/
│   └── navigation/
│       ├── Breadcrumb.tsx      # Breadcrumbs de navegação
│       └── FolderExplorer.tsx  # Visualização tipo explorer
├── utils/
│   └── breadcrumbs.ts          # Funções utilitárias
└── stores/
    └── workspaceStore.ts       # Estado de navegação e renome
```

## Estado Global

### Explorer View
```typescript
explorerView: {
  folderPath: string;        // Caminho absoluto
  folderRelativePath: string; // Caminho relativo
  folderName: string;        // Nome da pasta
} | null
```

### Renaming Item
```typescript
renamingItem: {
  path: string;
  type: 'folder' | 'file';
  isNew: boolean;      // true = acabou de ser criado
  suggestedName: string;
} | null
```

## Regras para Futuras Integrações

Ao adicionar novos tipos de arquivos (ex: imagens, PDFs, etc.):

1. **Criação**: Sempre usar padrão "Novo [Tipo]" + rename automático
2. **Visualização**: Abrir em viewer apropriado ou modo explorer
3. **Navegação**: Integrar com breadcrumbs existentes
4. **Renome**: Usar estado global `renamingItem` para consistência
