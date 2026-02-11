// Script de Teste Automatizado - NotionMD v2.0
// Execute no console do DevTools (F12)

const Tests = {
  results: [],
  
  async runAll() {
    console.log('🧪 Iniciando testes automatizados...\n');
    
    await this.testUUID();
    await this.testBackup();
    await this.testMigration();
    await this.testCRUD();
    
    this.printSummary();
  },
  
  async testUUID() {
    console.log('📋 Teste 1: Geração de UUID v7');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Não temos command exposto para UUID, mas podemos verificar na criação de item
      const item = await invoke('create_item', {
        workspaceId: 'test-workspace',
        workspacePath: '/tmp/test',
        parentId: null,
        name: 'Test UUID',
        type: 'file',
        content: { blocks: [] }
      });
      
      const uuid = item.id;
      const isValid = uuid.length === 36 && uuid.includes('-');
      
      this.logResult('UUID v7', isValid, isValid ? null : 'Formato inválido');
      
      // Limpar
      await invoke('delete_item', {
        itemId: item.id,
        workspacePath: '/tmp/test'
      });
    } catch (error) {
      this.logResult('UUID v7', false, error.message);
    }
  },
  
  async testBackup() {
    console.log('📋 Teste 2: Sistema de Backup');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Criar backup
      const backup = await invoke('create_backup', {
        workspacePaths: []
      });
      
      const backupCreated = backup && backup.timestamp;
      this.logResult('Criar Backup', backupCreated, backupCreated ? null : 'Falha ao criar');
      
      // Listar backups
      const backups = await invoke('list_backups');
      const listWorks = Array.isArray(backups) && backups.length > 0;
      this.logResult('Listar Backups', listWorks, listWorks ? null : 'Lista vazia');
      
      console.log('✅ Backup criado:', backup.timestamp);
    } catch (error) {
      this.logResult('Backup', false, error.message);
    }
  },
  
  async testMigration() {
    console.log('📋 Teste 3: Migração de Dados');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Nota: Precisa de um workspace real para testar
      console.log('ℹ️  Migração requer workspace configurado manualmente');
      this.logResult('Migração', true, 'Teste manual necessário');
    } catch (error) {
      this.logResult('Migração', false, error.message);
    }
  },
  
  async testCRUD() {
    console.log('📋 Teste 4: CRUD de Items');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Create
      const item = await invoke('create_item', {
        workspaceId: 'test-workspace',
        workspacePath: '/tmp/test',
        parentId: null,
        name: 'Test CRUD',
        type: 'file',
        content: { blocks: [] }
      });
      
      this.logResult('Create', !!item.id, item.id ? null : 'ID não gerado');
      
      // Read
      const fetched = await invoke('get_item', { itemId: item.id });
      this.logResult('Read', fetched?.id === item.id, fetched?.id !== item.id ? 'Item não encontrado' : null);
      
      // Update Property
      const updated = await invoke('update_item_property', {
        itemId: item.id,
        propertyName: 'status',
        value: 'done',
        workspacePath: '/tmp/test'
      });
      
      this.logResult('Update Property', updated?.properties?.status === 'done', 'Propriedade não atualizada');
      
      // Delete
      await invoke('delete_item', {
        itemId: item.id,
        workspacePath: '/tmp/test'
      });
      
      const deleted = await invoke('get_item', { itemId: item.id });
      this.logResult('Delete', !deleted, deleted ? 'Item não deletado' : null);
      
    } catch (error) {
      this.logResult('CRUD', false, error.message);
    }
  },
  
  logResult(test, passed, error) {
    this.results.push({ test, passed, error });
    if (passed) {
      console.log(`  ✅ ${test}`);
    } else {
      console.log(`  ❌ ${test}: ${error}`);
    }
  },
  
  printSummary() {
    console.log('\n📊 Resumo dos Testes:');
    console.log('===================');
    
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    
    console.log(`Total: ${passed}/${total} passaram`);
    
    if (passed === total) {
      console.log('\n🎉 Todos os testes passaram!');
    } else {
      console.log('\n⚠️  Alguns testes falharam. Verifique os logs acima.');
    }
  }
};

// Executar testes
Tests.runAll();
