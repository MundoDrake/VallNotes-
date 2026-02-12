// ============================================
// App Example - Demonstração dos novos componentes
// ============================================

import { useState, useCallback } from "react";
import { Sidebar } from "./components/sidebar/SidebarTree";
import { BoardView } from "./components/views/BoardView";
import { ItemDetail } from "./components/items/ItemDetail";
import { EditorWrapper } from "./components/editor/EditorWrapper";
import type { Item, ItemId } from "./types";

// ============================================
// Example 1: Layout com Sidebar + Editor
// ============================================

export function ExampleSidebarEditor() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const workspaceId = "workspace-123";

  return (
    <div className="flex h-screen">
      {/* Sidebar com navegação em árvore */}
      <Sidebar
        workspaceId={workspaceId}
        selectedItemId={selectedItemId}
        onSelectItem={(item: Item) => setSelectedItemId(item.id)}
      />

      {/* Editor */}
      <div className="flex-1">
        {selectedItemId ? (
          <EditorWrapper itemId={selectedItemId} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            Selecione um item para editar
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Example 2: Kanban Board com Modal
// ============================================

export function ExampleKanbanBoard() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const workspaceId = "workspace-123";

  const handleSelectItem = useCallback((item: Item) => {
    setSelectedItemId(item.id);
    setIsDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setIsDetailOpen(false);
    setSelectedItemId(null);
  }, []);

  return (
    <div className="h-screen flex flex-col">
      {/* Kanban Board */}
      <div className="flex-1">
        <BoardView
          workspaceId={workspaceId}
          onSelectItem={handleSelectItem}
        />
      </div>

      {/* Item Detail Modal */}
      {selectedItemId && (
        <ItemDetail
          itemId={selectedItemId}
          isOpen={isDetailOpen}
          onClose={handleCloseDetail}
        />
      )}
    </div>
  );
}

// ============================================
// Example 3: Layout Completo (Sidebar + Board + Editor)
// ============================================

export function ExampleFullLayout() {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
  const [viewMode, setViewMode] = useState<'board' | 'editor'>('board');
  const workspaceId = "workspace-123";

  return (
    <div className="flex h-screen">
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
        {/* Toolbar */}
        <div className="flex items-center gap-4 px-4 py-2 border-b">
          <button
            onClick={() => setViewMode('board')}
            className={`px-4 py-2 rounded-lg text-sm ${
              viewMode === 'board' 
                ? 'bg-blue-100 text-blue-700' 
                : 'hover:bg-gray-100'
            }`}
          >
            Quadro
          </button>
          <button
            onClick={() => setViewMode('editor')}
            className={`px-4 py-2 rounded-lg text-sm ${
              viewMode === 'editor' 
                ? 'bg-blue-100 text-blue-700' 
                : 'hover:bg-gray-100'
            }`}
          >
            Editor
          </button>
        </div>

        {/* Content */}
        <div className="flex-1">
          {viewMode === 'board' ? (
            <BoardView
              workspaceId={workspaceId}
              onSelectItem={(item: Item) => {
                setSelectedItemId(item.id);
                setViewMode('editor');
              }}
            />
          ) : selectedItemId ? (
            <EditorWrapper itemId={selectedItemId} />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Selecione um item no sidebar ou no quadro
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Example 4: Editor Simples
// ============================================

export function ExampleSimpleEditor() {
  const itemId = "item-123";

  return (
    <div className="h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">Editor Conectado ao SQLite</h1>
      <div className="h-[600px] border rounded-lg overflow-hidden">
        <EditorWrapper itemId={itemId} />
      </div>
    </div>
  );
}
