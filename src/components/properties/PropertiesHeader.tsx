import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { FolderConfig, Note, PropertyValue } from '../../types';
import { getDefaultPropertyValue } from '../../services/folderConfig';
import { PropertyBadge } from './PropertyBadge';

interface PropertiesHeaderProps {
  note: Note;
  folderConfig: FolderConfig | null;
  onChange: (properties: PropertyValue[]) => void;
  onCreateConfig: () => Promise<void>;
}

export function PropertiesHeader({ 
  note, 
  folderConfig, 
  onChange, 
  onCreateConfig 
}: PropertiesHeaderProps) {
  const [isLoading, setIsLoading] = useState(false);
  
  // Se não tem config, mostrar botão para criar
  if (!folderConfig) {
    return (
      <div className="px-8 pb-2">
        <button
          onClick={async () => {
            setIsLoading(true);
            try {
              await onCreateConfig();
            } finally {
              setIsLoading(false);
            }
          }}
          disabled={isLoading}
          className="
            inline-flex items-center gap-1 px-2 py-1 text-xs text-gray-500
            hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors
          "
        >
          <Plus size={12} />
          {isLoading ? 'Criando...' : 'Propriedades'}
        </button>
      </div>
    );
  }
  
  // Tem config, renderizar badges
  const currentProperties = note.properties || [];
  
  const handlePropertyChange = (propertyId: string, value: string | string[] | number | null) => {
    const newProperties = [...currentProperties];
    const existingIndex = newProperties.findIndex(p => p.propertyId === propertyId);
    
    if (existingIndex >= 0) {
      newProperties[existingIndex] = { propertyId, value };
    } else {
      newProperties.push({ propertyId, value });
    }
    
    onChange(newProperties);
  };
  
  return (
    <div className="px-8 pb-3">
      <div className="flex flex-wrap items-center gap-2">
        {folderConfig.properties.map((definition) => {
          const value = currentProperties.find(p => p.propertyId === definition.id);
          
          // Se não tem valor e tem defaultValue, aplicar
          const displayValue = value || { 
            propertyId: definition.id, 
            value: getDefaultPropertyValue(definition) 
          };
          
          return (
            <PropertyBadge
              key={definition.id}
              definition={definition}
              value={displayValue}
              onChange={(val) => handlePropertyChange(definition.id, val)}
            />
          );
        })}
      </div>
    </div>
  );
}
