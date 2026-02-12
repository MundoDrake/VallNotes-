// ============================================
// Sprint5Example - Exemplo de uso dos componentes do Sprint 5
// ============================================

import { useState } from "react";
import { Sidebar } from "./components/sidebar/SidebarTree";
import { TableView, BoardView, CalendarView } from "./components/views";
import { BulkActionBar } from "./components/views/common";
import { ItemDetail } from "./components/items/ItemDetail";
import { ItemRelations } from "./components/items/ItemRelations";
import { CommandPalette } from "./components/CommandPalette";
import { useCommandPalette, useItems } from "./hooks";
import type { Item, ItemId } from "./types";

// ============================================
// Example 1: TableView com Bulk Actions
// ============================================

export function ExampleTableWithBulkActions() {
  const [selectedItems, setSelectedItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const workspaceId = "workspace-123";

  // Note: In a real implementation, TableView would expose row selection
  // For now, this is a conceptual example
  return (
    <div className="h-screen flex flex-col">
      <div className="flex-1">
        <TableView
          workspaceId={workspaceId}
          onSelectItem={(item) => setSelectedItemId(item.id)}
        />
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedItems={selectedItems}
        onClearSelection={() => setSelectedItems([])}
        onActionComplete={() => {
          // Refresh data if needed
          setSelectedItems([]);
        }}
      />

      {/* Item Detail Modal */}
      {selectedItemId && (
        <ItemDetail
          itemId={selectedItemId}
          isOpen={!!selectedItemId}
          onClose={() => setSelectedItemId(null)}
        />
      )}
    </div>
  );
}

// ============================================
// Example 2: Calendar View
// ============================================

export function ExampleCalendarView() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex flex-col">
      <CalendarView
        workspaceId={workspaceId}
        onSelectItem={(item) => setSelectedItemId(item.id)}
        onCreateItem={(date) => {
          console.log('Create item for date:', date);
        }}
      />

      {selectedItemId && (
        <ItemDetail
          itemId={selectedItemId}
          isOpen={!!selectedItemId}
          onClose={() => setSelectedItemId(null)}
        />
      )}
    </div>
  );
}

// ============================================
// Example 3: Item with Relations
// ============================================

export function ExampleItemWithRelations() {
  const itemId = "item-123";

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Gerenciar Relações do Item</h1>
      
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg border 
                    border-gray-200 dark:border-gray-700 p-6">
        <ItemRelations itemId={itemId} />
      </div>
    </div>
  );
}

// ============================================
// Example 4: Layout Completo com todas as Views
// ============================================

export function ExampleFullSprint5() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const [viewMode, setViewMode] = useState<'board' | 'table' | 'calendar'>('board');
  const [selectedItems, setSelectedItems] = useState<Item[]>([]);
  const { isOpen, close, toggle } = useCommandPalette();
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex">
      {/* Sidebar */}
      <Sidebar
        workspaceId={workspaceId}
        selectedItemId={selectedItemId}
        onSelectItem={(item: Item) => setSelectedItemId(item.id)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setViewMode('board')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${viewMode === 'board' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${viewMode === 'table' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
            >
              Tabela
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${viewMode === 'calendar' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
            >
              Calendário
            </button>
          </div>

          <button
            onClick={toggle}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 
                     rounded-lg text-sm transition-colors"
          >
            <span>⌘K</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {viewMode === 'board' && (
            <BoardView
              workspaceId={workspaceId}
              onSelectItem={(item) => setSelectedItemId(item.id)}
            />
          )}
          {viewMode === 'table' && (
            <TableView
              workspaceId={workspaceId}
              onSelectItem={(item) => setSelectedItemId(item.id)}
            />
          )}
          {viewMode === 'calendar' && (
            <CalendarView
              workspaceId={workspaceId}
              onSelectItem={(item) => setSelectedItemId(item.id)}
            />
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedItems={selectedItems}
        onClearSelection={() => setSelectedItems([])}
      />

      {/* Command Palette */}
      <CommandPalette
        workspaceId={workspaceId}
        isOpen={isOpen}
        onClose={close}
        onSelectItem={(item) => {
          setSelectedItemId(item.id);
          close();
        }}
      />

      {/* Item Detail with Relations */}
      {selectedItemId && (
        <ItemDetail
          itemId={selectedItemId}
          isOpen={!!selectedItemId}
          onClose={() => setSelectedItemId(null)}
        >
          {/* ItemRelations would be rendered inside ItemDetail */}
          <ItemRelations itemId={selectedItemId} />
        </ItemDetail>
      )}
    </div>
  );
}

// ============================================
// Example 5: Bulk Operations Demo
// ============================================

export function ExampleBulkOperations() {
  const [selectedItems, setSelectedItems] = useState<Item[]>([]);
  const workspaceId = "workspace-123";
  
  // Simulate selecting items
  const { data: items = [] } = useItems({ workspaceId });

  const toggleSelection = (item: Item) => {
    setSelectedItems(prev => {
      const exists = prev.find(i => i.id === item.id);
      if (exists) {
        return prev.filter(i => i.id !== item.id);
      }
      return [...prev, item];
    });
  };

  return (
    <div className="h-screen flex flex-col p-8">
      <h1 className="text-2xl font-bold mb-4">Demo de Operações em Massa</h1>
      <p className="text-gray-500 mb-6">
        Selecione múltiplos items abaixo para ver a barra de ações em massa aparecer.
      </p>

      {/* Mock Item List */}
      <div className="flex-1 overflow-auto border rounded-lg">
        <div className="divide-y">
          {items.slice(0, 10).map(item => (
            <label
              key={item.id}
              className="flex items-center gap-4 p-4 hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedItems.some(i => i.id === item.id)}
                onChange={() => toggleSelection(item)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="font-medium">{item.title || 'Sem título'}</span>
              <span className="text-sm text-gray-400 ml-auto">{item.type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedItems={selectedItems}
        onClearSelection={() => setSelectedItems([])}
      />
    </div>
  );
}
