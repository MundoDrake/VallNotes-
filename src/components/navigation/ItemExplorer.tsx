import { useCallback } from 'react';
import { useItemsByParent } from '../../hooks/useItems';
import { useItemsStore } from '../../stores/itemsStore';
import type { Item, ItemId } from '../../types/item';

interface ItemExplorerProps {
  rootItemId?: ItemId;
}

export function ItemExplorer({ rootItemId }: ItemExplorerProps) {
  const { data: items, isLoading } = useItemsByParent(rootItemId || null);
  
  if (isLoading) return <div className="p-4 text-gray-500">Carregando...</div>;
  
  return (
    <div className="item-explorer">
      {items?.map(item => (
        <ItemTreeNode key={item.id} item={item} />
      ))}
    </div>
  );
}

// Componente recursivo memoizado - CORRETO
interface ItemTreeNodeProps {
  item: Item;
}

function ItemTreeNode({ item }: ItemTreeNodeProps) {
  // Hooks devem ser chamados no topo do componente, nunca em condicionais ou loops
  const { 
    expandedItemIds, 
    activeItemId, 
    selectItem, 
    toggleExpanded, 
    getChildren 
  } = useItemsStore();
  
  const children = getChildren(item.id);
  const isExpanded = expandedItemIds.has(item.id);
  const isSelected = activeItemId === item.id;
  
  const handleToggle = useCallback(() => {
    toggleExpanded(item.id);
  }, [item.id, toggleExpanded]);
  
  const handleSelect = useCallback(() => {
    if (item.type === 'file') {
      selectItem(item.id);
    } else {
      toggleExpanded(item.id);
    }
  }, [item.id, item.type, selectItem, toggleExpanded]);
  
  const getItemIcon = (type: string) => {
    switch (type) {
      case 'folder': return '📁';
      case 'database': return '🗃️';
      case 'file': return '📄';
      default: return '📄';
    }
  };
  
  return (
    <div className="item-node">
      <div 
        className={`item-row flex items-center gap-1 px-2 py-1 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 rounded ${
          isSelected ? 'bg-blue-100 dark:bg-blue-900' : ''
        }`}
      >
        {item.type !== 'file' && (
          <span 
            className="toggle-icon w-4 text-center text-gray-500"
            onClick={(e) => {
              e.stopPropagation();
              handleToggle();
            }}
          >
            {isExpanded ? '▼' : '▶'}
          </span>
        )}
        {item.type === 'file' && <span className="w-4" />}
        
        <span className="item-icon">{getItemIcon(item.type)}</span>
        <span 
          className="item-name text-sm truncate"
          onClick={handleSelect}
        >
          {item.title}
        </span>
      </div>
      
      {isExpanded && item.type !== 'file' && children.length > 0 && (
        <div className="item-children ml-4 border-l border-gray-200 dark:border-gray-700">
          {children.map(child => (
            <ItemTreeNode key={child.id} item={child} />
          ))}
        </div>
      )}
    </div>
  );
}
