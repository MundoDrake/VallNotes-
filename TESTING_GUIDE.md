# 🧪 Guia de Teste - VallNotes Implementation

## ✅ Funcionalidades Implementadas

### Fase 0: Cache de I/O
- [x] Cache de folder configs para evitar leituras repetidas do disco
- [x] Primeira navegação lê do disco, segundas usam cache

### Fase 1: VallNotes com Tipos
- [x] Tipos: `folder` | `project` | `space`
- [x] Arquivo `.vallnotes.json` com configuração completa
- [x] Migração automática de `.folder-config.json` → `.vallnotes.json`
- [x] Ícones diferentes na sidebar (Folder 🟡 / Project 🟣 / Space 🔵)

### Fase 2: Layout Split
- [x] Modo Full: mostra apenas Contexto OU Editor
- [x] Modo Split: Contexto (50%) + Editor (50%) lado a lado
- [x] Toggle no header para alternar modos
- [x] Persiste preferência no localStorage

### Fase 3: Frontmatter YAML
- [x] Notas como arquivos `.md` com YAML frontmatter
- [x] Formato:
  ```yaml
  ---
  title: Minha Nota
  status: in-progress
  priority: high
  created: 2026-02-13
  updated: 2026-02-13
  ---
  
  # Conteúdo em Markdown
  ```
- [x] ProjectTable e Kanban leem propriedades do frontmatter
- [x] Drag-and-drop no Kanban atualiza frontmatter automaticamente
- [x] Compatível com editores externos (Obsidian, VSCode)

---

## 🎯 Cenários de Teste

### Teste 1: Criar Pasta com Config (Vira Project)

1. **Criar pasta com .folder-config.json (legado)**
   ```bash
   mkdir "Meu Projeto"
   echo '{"properties": [{"id": "status", "name": "Status", "type": "select", "options": [{"value": "todo", "label": "Todo"}]}]}' > "Meu Projeto/.folder-config.json"
   ```

2. **Abrir no app**
   - Navegar até a pasta na sidebar
   - Verificar se ícone muda para Box (roxo) - indica tipo 'project'
   - Clicar na pasta

3. **Verificar migração**
   - Verificar se arquivo `.vallnotes.json` foi criado
   - Verificar se `.folder-config.json.backup.json` foi criado
   - Conteúdo esperado em `.vallnotes.json`:
     ```json
     {
       "version": "1.0",
       "type": "project",
       "name": "Meu Projeto",
       "icon": "layout",
       "defaultView": "board"
     }
     ```

### Teste 2: Criar Nota dentro de Project

1. **Criar nota no Project**
   - Abrir o Project
   - Clicar em "Nova Nota"
   - Digitar título: "Implementar Feature X"

2. **Verificar arquivo criado**
   - Arquivo: `Meu Projeto/Implementar Feature X.md`
   - Conteúdo esperado:
     ```markdown
     ---
     title: Implementar Feature X
     status: todo
     priority: medium
     created: 2026-02-13
     updated: 2026-02-13
     ---
     
     # Implementar Feature X
     
     ```

3. **Abrir em editor externo**
   - Abrir arquivo no VSCode/Obsidian
   - Verificar se frontmatter é reconhecido
   - Editar status para `in-progress`
   - Salvar

4. **Verificar no app**
   - A nota deve aparecer no Kanban na coluna "In Progress"

### Teste 3: Layout Split

1. **Abrir Project em modo Table/Kanban**
   - Clicar em pasta do tipo Project
   - Ver Project Dashboard

2. **Clicar em uma nota**
   - Clicar no título de uma nota na tabela
   - **Antes (bug)**: Dashboard fechava, mostrava só editor
   - **Depois (fix)**: Dashboard permanece visível, editor abre ao lado

3. **Testar toggle de layout**
   - Clicar no ícone de layout no header
   - Alternar entre Full e Split
   - Verificar que a preferência persiste ao recarregar

### Teste 4: Kanban Drag & Drop

1. **Abrir Project em modo Kanban**
   - Clicar no botão Kanban

2. **Mover card entre colunas**
   - Arrastar nota de "Todo" para "In Progress"
   - Soltar

3. **Verificar atualização**
   - Abrir arquivo .md da nota
   - Verificar se frontmatter foi atualizado:
     ```yaml
     ---
     status: in-progress  # <-- Deve estar atualizado!
     updated: 2026-02-13  # <-- Timestamp atualizado!
     ---
     ```

### Teste 5: Cache de Navegação

1. **Navegar para pasta**
   - Clicar em pasta Project
   - Verificar no console: `[vallnotes] Migrando config legado` (se for primeira vez)

2. **Navegar para outra pasta e voltar**
   - Ir para pasta diferente
   - Voltar para pasta original
   - **Deve ser instantâneo** (sem leitura de disco)
   - Verificar no console: não deve aparecer log de migração

---

## 🔍 Debug

### Console Logs

Habilite logs detalhados no console do navegador:

```javascript
// No console do DevTools
localStorage.setItem('debug', 'vallnotes:*')
```

Logs esperados:
- `[vallnotes] Migrando config legado em: /path/to/folder`
- `[vallnotes] Config salvo em: /path/to/folder`
- `[FileSystemItem] VallNotes config cached: /path/to/folder project`
- `[useProjectFiles] Scanning path: /path/to/folder`

### Verificar Estado

```javascript
// No console do DevTools
const state = JSON.parse(localStorage.getItem('notionmd-workspace-ui'))
console.log('Layout mode:', state.layoutMode)
console.log('Folder configs cache:', Object.keys(state.folderConfigsCache || {}))
```

---

## ⚠️ Problemas Conhecidos

1. **Sprint5Example.tsx**: Erro de tipagem não relacionado (ignorar)
2. **Edição de views**: Salvar preferência de view (table/kanban) está usando updateVallNotesConfig mas pode não persistir corretamente ainda

---

## 🎉 Sucesso!

Se todos os testes passarem, você tem:
- ✅ Sistema VallNotes funcional com tipos
- ✅ Layout split funcionando
- ✅ Notas em Markdown com frontmatter YAML
- ✅ Integração completa Project ↔ Notas
- ✅ Cache performático

**Parabéns!** 🚀
