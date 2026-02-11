import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Item, ItemId, ItemsState } from '../types/item';

interface ItemsStore {
  // Estado normalizado
  items: ItemsState;
  
  // UI State
  activeItemId: ItemId | null;
  expandedItemIds: Set<ItemId>;
  
  // Ações
  setItems: (items: Item[]) => void;
  addItem: (item: Item) => void;
  updateItem: (id: ItemId, updates: Partial<Item>) => void;
  removeItem: (id: ItemId) => void;
  moveItem: (id: ItemId, newParentId: ItemId | null) => void;
  
  // Seleção
  selectItem: (id: ItemId | null) => void;
  toggleExpanded: (id: ItemId) => void;
  expandItem: (id: ItemId) => void;
  collapseItem: (id: ItemId) => void;
  
  // Getters computados
  getItemById: (id: ItemId) => Item | undefined;
  getChildren: (parentId: ItemId | null) => Item[];
  getItemPath: (id: ItemId) => Item[];
  getDescendants: (id: ItemId) => Item[];
}

export const useItemsStore = create<ItemsStore>()(
  persist(
    (set, get) => ({
      // Estado inicial
      items: {
        byId: {},
        allIds: [],
        rootIds: [],
        childrenByParent: {},
      },
      activeItemId: null,
      expandedItemIds: new Set(),
      
      // Set items (reconstrói índices)
      setItems: (items) => {
        const byId: Record<ItemId, Item> = {};
        const childrenByParent: Record<ItemId, ItemId[]> = {};
        const rootIds: ItemId[] = [];
        
        items.forEach(item => {
          byId[item.id] = item;
          
          if (item.parentId) {
            if (!childrenByParent[item.parentId]) {
              childrenByParent[item.parentId] = [];
            }
            childrenByParent[item.parentId].push(item.id);
          } else {
            rootIds.push(item.id);
          }
        });
        
        set({
          items: {
            byId,
            allIds: items.map(i => i.id),
            rootIds,
            childrenByParent,
          },
        });
      },
      
      // Add single item
      addItem: (item) => {
        set((state) => {
          const newById = { ...state.items.byId, [item.id]: item };
          const newAllIds = [...state.items.allIds, item.id];
          const newChildrenByParent = { ...state.items.childrenByParent };
          const newRootIds = [...state.items.rootIds];
          
          if (item.parentId) {
            if (!newChildrenByParent[item.parentId]) {
              newChildrenByParent[item.parentId] = [];
            }
            newChildrenByParent[item.parentId].push(item.id);
          } else {
            newRootIds.push(item.id);
          }
          
          return {
            items: {
              byId: newById,
              allIds: newAllIds,
              rootIds: newRootIds,
              childrenByParent: newChildrenByParent,
            },
          };
        });
      },
      
      // Update item
      updateItem: (id, updates) => {
        set((state) => {
          const item = state.items.byId[id];
          if (!item) return state;
          
          const updatedItem = { ...item, ...updates };
          
          return {
            items: {
              ...state.items,
              byId: { ...state.items.byId, [id]: updatedItem },
            },
          };
        });
      },
      
      // Remove item (com cascade)
      removeItem: (id) => {
        set((state) => {
          const item = state.items.byId[id];
          if (!item) return state;
          
          const newById = { ...state.items.byId };
          const newAllIds = state.items.allIds.filter(iid => iid !== id);
          const newChildrenByParent = { ...state.items.childrenByParent };
          const newRootIds = state.items.rootIds.filter(iid => iid !== id);
          
          // Remover da lista de filhos do pai
          if (item.parentId && newChildrenByParent[item.parentId]) {
            newChildrenByParent[item.parentId] = newChildrenByParent[item.parentId]
              .filter(iid => iid !== id);
          }
          
          // Remover item e todos os descendentes
          const removeDescendants = (itemId: ItemId) => {
            delete newById[itemId];
            const children = newChildrenByParent[itemId] || [];
            children.forEach(removeDescendants);
            delete newChildrenByParent[itemId];
          };
          
          removeDescendants(id);
          
          return {
            items: {
              byId: newById,
              allIds: newAllIds.filter(iid => newById[iid]),
              rootIds: newRootIds.filter(iid => newById[iid]),
              childrenByParent: newChildrenByParent,
            },
          };
        });
      },
      
      // Move item
      moveItem: (id, newParentId) => {
        set((state) => {
          const item = state.items.byId[id];
          if (!item) return state;
          
          const newById = { ...state.items.byId };
          const newChildrenByParent = { ...state.items.childrenByParent };
          const newRootIds = [...state.items.rootIds];
          
          // Remover do pai antigo
          if (item.parentId && newChildrenByParent[item.parentId]) {
            newChildrenByParent[item.parentId] = newChildrenByParent[item.parentId]
              .filter(iid => iid !== id);
          } else {
            const idx = newRootIds.indexOf(id);
            if (idx >= 0) newRootIds.splice(idx, 1);
          }
          
          // Adicionar ao novo pai
          if (newParentId) {
            if (!newChildrenByParent[newParentId]) {
              newChildrenByParent[newParentId] = [];
            }
            newChildrenByParent[newParentId].push(id);
          } else {
            newRootIds.push(id);
          }
          
          // Atualizar item
          newById[id] = { ...item, parentId: newParentId };
          
          return {
            items: {
              ...state.items,
              byId: newById,
              rootIds: newRootIds,
              childrenByParent: newChildrenByParent,
            },
          };
        });
      },
      
      // Seleção
      selectItem: (id) => set({ activeItemId: id }),
      
      toggleExpanded: (id) => {
        set((state) => {
          const newExpanded = new Set(state.expandedItemIds);
          if (newExpanded.has(id)) {
            newExpanded.delete(id);
          } else {
            newExpanded.add(id);
          }
          return { expandedItemIds: newExpanded };
        });
      },
      
      expandItem: (id) => {
        set((state) => {
          const newExpanded = new Set(state.expandedItemIds);
          newExpanded.add(id);
          return { expandedItemIds: newExpanded };
        });
      },
      
      collapseItem: (id) => {
        set((state) => {
          const newExpanded = new Set(state.expandedItemIds);
          newExpanded.delete(id);
          return { expandedItemIds: newExpanded };
        });
      },
      
      // Getters
      getItemById: (id) => get().items.byId[id],
      
      getChildren: (parentId) => {
        const state = get();
        const childIds = parentId 
          ? state.items.childrenByParent[parentId] || []
          : state.items.rootIds;
        return childIds.map(id => state.items.byId[id]).filter(Boolean);
      },
      
      getItemPath: (id) => {
        const state = get();
        const path: Item[] = [];
        let currentId: ItemId | null = id;
        
        while (currentId) {
          const item: Item | undefined = state.items.byId[currentId];
          if (!item) break;
          path.unshift(item);
          currentId = item.parentId;
        }
        
        return path;
      },
      
      getDescendants: (id) => {
        const state = get();
        const descendants: Item[] = [];
        
        const collect = (itemId: ItemId) => {
          const children = state.items.childrenByParent[itemId] || [];
          children.forEach(childId => {
            const child = state.items.byId[childId];
            if (child) {
              descendants.push(child);
              collect(childId);
            }
          });
        };
        
        collect(id);
        return descendants;
      },
    }),
    {
      name: 'notionmd-items-storage',
      partialize: (state) => ({
        expandedItemIds: Array.from(state.expandedItemIds),
        activeItemId: state.activeItemId,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.expandedItemIds)) {
          state.expandedItemIds = new Set(state.expandedItemIds);
        }
      },
    }
  )
);
