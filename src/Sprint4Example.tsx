// ============================================
// Sprint4Example - Exemplo de uso dos componentes do Sprint 4
// ============================================

import { useState } from "react";
import { Sidebar } from "./components/sidebar/SidebarTree";
import { BoardView, TableView } from "./components/views";
import { FilterBar } from "./components/views/common";
import { CommandPalette } from "./components/CommandPalette";
import { ItemDetail } from "./components/items/ItemDetail";
import { useCommandPalette } from "./hooks";
import type { Item, ItemId, ItemStatus, ItemType } from "./types";

// ============================================
// Example 1: TableView com Filtros
// ============================================

export function ExampleTableWithFilters() {
  const [filters, setFilters] = useState<{ 
    itemTypes?: ItemType[]; 
    status?: ItemStatus;
    priority?: number;
  }>({});
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex flex-col">
      {/* Toolbar com filtros */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">Tabela de Items</h1>
          <FilterBar 
            onFiltersChange={(filterConditions) => {
              // Converter FilterCondition[] para o formato do useItems
              const newFilters: typeof filters = {};
              filterConditions.forEach(fc => {
                if (fc.field === 'status' && fc.value) {
                  newFilters.status = fc.value as ItemStatus;
                }
                if (fc.field === 'priority' && fc.value) {
                  newFilters.priority = Number(fc.value);
                }
                if (fc.field === 'type' && fc.value) {
                  newFilters.itemTypes = [fc.value as ItemType];
                }
              });
              setFilters(newFilters);
            }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1">
        <TableView
          workspaceId={workspaceId}
          filters={filters}
          onSelectItem={(item) => setSelectedItemId(item.id)}
        />
      </div>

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
// Example 2: Kanban com Command Palette
// ============================================

export function ExampleKanbanWithCommandPalette() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const { isOpen, close, toggle } = useCommandPalette();
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h1 className="text-xl font-bold">Kanban Board</h1>
        <div className="flex items-center gap-4">
          <button
            onClick={toggle}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 
                     rounded-lg text-sm transition-colors"
          >
            <span>Buscar</span>
            <kbd className="px-2 py-0.5 text-xs bg-white rounded">⌘K</kbd>
          </button>
        </div>
      </div>

      {/* Kanban */}
      <div className="flex-1">
        <BoardView
          workspaceId={workspaceId}
          onSelectItem={(item) => setSelectedItemId(item.id)}
        />
      </div>

      {/* Command Palette */}
      <CommandPalette
        workspaceId={workspaceId}
        isOpen={isOpen}
        onClose={close}
        onSelectItem={(item) => {
          setSelectedItemId(item.id);
          close();
        }}
        onNavigate={(path) => {
          console.log('Navigate to:', path);
          close();
        }}
        onCreateItem={(type) => {
          console.log('Create new:', type);
          close();
        }}
      />

      {/* Item Detail */}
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
// Example 3: Layout Completo (Sidebar + Views + Command Palette)
// ============================================

export function ExampleFullSprint4() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const [viewMode, setViewMode] = useState<'board' | 'table' | 'editor'>('board');
  const [filters, setFilters] = useState<{
    itemTypes?: ItemType[];
    status?: ItemStatus;
  }>({ itemTypes: ['task'] });
  
  const { isOpen, close, toggle } = useCommandPalette();
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex">
      {/* Sidebar */}
      <Sidebar
        workspaceId={workspaceId}
        selectedItemId={selectedItemId}
        onSelectItem={(item: Item) => {
          setSelectedItemId(item.id);
          setViewMode('editor');
        }}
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
          </div>

          <div className="flex items-center gap-3">
            <FilterBar
              onFiltersChange={(filterConditions) => {
                const newFilters: typeof filters = {};
                filterConditions.forEach(fc => {
                  if (fc.field === 'status' && fc.value) {
                    newFilters.status = fc.value as ItemStatus;
                  }
                });
                setFilters(newFilters);
              }}
            />
            <button
              onClick={toggle}
              className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 
                       rounded-lg text-sm transition-colors"
            >
              <span>⌘K</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {viewMode === 'board' && (
            <BoardView
              workspaceId={workspaceId}
              filters={filters}
              onSelectItem={(item) => {
                setSelectedItemId(item.id);
                setViewMode('editor');
              }}
            />
          )}
          {viewMode === 'table' && (
            <TableView
              workspaceId={workspaceId}
              filters={filters}
              onSelectItem={(item) => {
                setSelectedItemId(item.id);
                setViewMode('editor');
              }}
            />
          )}
        </div>
      </div>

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
// Example 4: Tabela Virtualizada com 1000+ Items
// ============================================

export function ExampleVirtualizedTable() {
  const workspaceId = "workspace-123";

  return (
    <div className="h-screen flex flex-col p-8">
      <div className="mb-4">
        <h1 className="text-2xl font-bold">Tabela Virtualizada</h1>
        <p className="text-gray-500">
          Com @tanstack/react-virtual - renderiza apenas ~30 linhas no DOM,
          mesmo com milhares de items
        </p>
      </div>
      
      <div className="flex-1 border rounded-lg overflow-hidden">
        <TableView
          workspaceId={workspaceId}
          onSelectItem={(item) => console.log('Selected:', item)}
        />
      </div>
    </div>
  );
}
