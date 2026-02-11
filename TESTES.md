# Testes de Integração - NotionMD v2.0

## Status dos Testes

✅ **Compilação Rust** - SUCESSO  
✅ **Compilação TypeScript** - SUCESSO  
⏳ **Testes Funcionais** - Pendente execução manual

---

## 1. Teste de Backup/Restore

### Pré-requisitos
- Ter pelo menos um workspace configurado
- Ter algumas notas criadas

### Procedimento
1. **Criar Backup**
   ```typescript
   // No console do DevTools
   const { invoke } = await import('@tauri-apps/api/core');
   const result = await invoke('create_backup', {
     workspacePaths: ['/caminho/do/workspace']
   });
   console.log('Backup criado:', result);
   ```
   
   **Verificar:**
   - [ ] Backup criado em `%APPDATA%/notion-md/backups/`
   - [ ] Arquivo `manifest.json` presente
   - [ ] Banco de dados copiado
   - [ ] Arquivos JSON copiados

2. **Listar Backups**
   ```typescript
   const backups = await invoke('list_backups');
   console.log('Backups:', backups);
   ```
   
   **Verificar:**
   - [ ] Lista retornada com metadados
   - [ ] Timestamp correto
   - [ ] Versão da aplicação registrada

3. **Restaurar Backup**
   ```typescript
   await invoke('restore_backup', {
     timestamp: '20240115_120000'
   });
   ```
   
   **Verificar:**
   - [ ] Banco de dados restaurado
   - [ ] Arquivos JSON restaurados
   - [ ] Aplicação reinicia corretamente

---

## 2. Teste de Migração de Dados

### Pré-requisitos
- Workspace com arquivos JSON antigos (sem campo "id")

### Procedimento
1. **Escanear Workspace**
   ```typescript
   const result = await invoke('scan_and_index_workspace', {
     workspaceId: 'workspace-uuid',
     workspacePath: '/caminho/do/workspace'
   });
   console.log('Migração:', result);
   ```
   
   **Verificar:**
   - [ ] UUID v7 gerado para arquivos sem ID
   - [ ] Campo "id" injetado no JSON
   - [ ] Timestamps adicionados
   - [ ] Registros inseridos no SQLite
   - [ ] Parent_id extraído do path

2. **Verificar Status**
   ```typescript
   const status = await invoke('get_migration_status', {
     workspaceId: 'workspace-uuid'
   });
   console.log('Status:', status);
   ```
   
   **Verificar:**
   - [ ] Status = "completed"
   - [ ] Total de arquivos correto
   - [ ] Timestamp de migração registrado

3. **Reconstruir DB**
   ```typescript
   const result = await invoke('rebuild_database_from_files', {
     workspaceId: 'workspace-uuid',
     workspacePath: '/caminho/do/workspace'
   });
   ```
   
   **Verificar:**
   - [ ] DB reconstruído a partir dos JSONs
   - [ ] Todos os items presentes
   - [ ] Relações preservadas

---

## 3. Teste de CRUD de Items

### Procedimento
1. **Criar Item**
   ```typescript
   const item = await invoke('create_item', {
     workspaceId: 'workspace-uuid',
     workspacePath: '/caminho/do/workspace',
     parentId: null,
     name: 'Nova Nota',
     type: 'file',
     content: {
       blocks: [{ id: 'block-1', type: 'paragraph', content: [] }]
     }
   });
   console.log('Item criado:', item);
   ```
   
   **Verificar:**
   - [ ] UUID v7 gerado
   - [ ] Arquivo JSON criado no filesystem
   - [ ] Registro inserido no SQLite
   - [ ] JSON enriquecido com metadados

2. **Buscar Item**
   ```typescript
   const item = await invoke('get_item', {
     itemId: 'uuid-do-item'
   });
   ```
   
   **Verificar:**
   - [ ] Item retornado corretamente
   - [ ] Todos os campos presentes
   - [ ] Propriedades como objeto JSON

3. **Buscar por Parent**
   ```typescript
   const items = await invoke('get_items_by_parent', {
     parentId: 'parent-uuid' // ou null para raiz
   });
   ```
   
   **Verificar:**
   - [ ] Lista de filhos retornada
   - [ ] Ordenação: pastas primeiro, depois arquivos
   - [ ] Ordem alfabética dentro de cada tipo

4. **Atualizar Propriedade**
   ```typescript
   const updated = await invoke('update_item_property', {
     itemId: 'uuid-do-item',
     propertyName: 'status',
     value: 'done',
     workspacePath: '/caminho/do/workspace'
   });
   ```
   
   **Verificar:**
   - [ ] Propriedade atualizada no DB
   - [ ] Propriedade atualizada no arquivo JSON
   - [ ] Timestamp updated_at atualizado

5. **Mover Item**
   ```typescript
   const moved = await invoke('move_item', {
     itemId: 'uuid-do-item',
     newParentId: 'new-parent-uuid', // ou null
     newPath: 'nova/pasta/item.json',
     workspacePath: '/caminho/do/workspace'
   });
   ```
   
   **Verificar:**
   - [ ] Arquivo movido no filesystem
   - [ ] parent_id atualizado no JSON
   - [ ] Path atualizado no DB
   - [ ] Diretório destino criado se necessário

6. **Deletar Item**
   ```typescript
   await invoke('delete_item', {
     itemId: 'uuid-do-item',
     workspacePath: '/caminho/do/workspace'
   });
   ```
   
   **Verificar:**
   - [ ] Arquivo deletado do filesystem
   - [ ] Registro deletado do DB
   - [ ] Cascade: filhos também deletados

---

## 4. Teste do Frontend

### Procedimento
1. **Inicializar Store**
   ```typescript
   import { useItemsStore } from './stores/itemsStore';
   import { useWorkspaceItems } from './hooks/useItems';
   
   // Carregar items
   const { data: items } = useWorkspaceItems('workspace-uuid');
   
   // Setar na store
   const setItems = useItemsStore(state => state.setItems);
   if (items) setItems(items);
   ```
   
   **Verificar:**
   - [ ] Items normalizados (byId, childrenByParent)
   - [ ] Root IDs identificados
   - [ ] Estrutura de árvore correta

2. **Renderizar Explorer**
   ```tsx
   import { ItemExplorer } from './components/navigation/ItemExplorer';
   
   <ItemExplorer />
   ```
   
   **Verificar:**
   - [ ] Árvore renderizada
   - [ ] Pastas expansíveis
   - [ ] Ícones corretos (📁, 📄, 🗃️)
   - [ ] Seleção funcional

3. **Criar Item pelo Frontend**
   ```typescript
   const createItem = useCreateItem();
   
   createItem.mutate({
     workspaceId: 'workspace-uuid',
     workspacePath: '/caminho',
     parentId: null,
     name: 'Teste',
     type: 'file'
   });
   ```
   
   **Verificar:**
   - [ ] Item criado
   - [ ] Cache do React Query atualizada
   - [ ] UI atualizada automaticamente

---

## 5. Teste de Performance

### Procedimento
1. **Migração em Massa**
   - Criar 1000 arquivos JSON
   - Executar migração
   - Medir tempo
   
   **Esperado:** < 10 segundos

2. **Query Performance**
   ```typescript
   console.time('query');
   const items = await invoke('get_workspace_items', {
     workspaceId: 'workspace-uuid'
   });
   console.timeEnd('query');
   ```
   
   **Esperado:** < 100ms para 1000 items

3. **Search Performance**
   ```typescript
   console.time('search');
   const results = await invoke('search_items', {
     workspaceId: 'workspace-uuid',
     query: 'teste'
   });
   console.timeEnd('search');
   ```
   
   **Esperado:** < 50ms

---

## Checklist Final

- [ ] Todos os testes passaram
- [ ] Nenhum erro no console
- [ ] Backup funciona corretamente
- [ ] Migração funciona corretamente
- [ ] CRUD funciona corretamente
- [ ] Frontend renderiza corretamente
- [ ] Performance aceitável

---

## Comandos Úteis

```bash
# Limpar cache do TypeScript
npx tsc --build --force

# Verificar Rust
cd src-tauri && cargo check

# Build completo
npm run tauri build

# Dev mode
npm run tauri dev
```
