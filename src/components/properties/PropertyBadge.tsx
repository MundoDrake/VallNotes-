import { useState } from 'react';
import { Calendar } from 'lucide-react';
import type { PropertyDefinition, PropertyValue } from '../../types';
import { getColorClasses } from '../../utils/propertyColors';
import { StatusIcon } from './StatusIcon';
import { PropertyPopover } from './PropertyPopover';

interface PropertyBadgeProps {
  definition: PropertyDefinition;
  value: PropertyValue | undefined;
  onChange: (value: string | string[] | number | null) => void;
}

export function PropertyBadge({ definition, value, onChange }: PropertyBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  // Pegar valor atual ou default
  const currentValue = value?.value ?? definition.defaultValue;
  
  // Renderizar baseado no tipo
  if (definition.type === 'select') {
    const option = definition.options?.find(opt => opt.value === currentValue);
    const colors = getColorClasses(option?.color);
    
    return (
      <div className="relative inline-block">
        <button
          onClick={() => setIsOpen(true)}
          className={`
            inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
            border ${colors.bg} ${colors.text} ${colors.border} ${colors.hover}
            transition-colors cursor-pointer
          `}
        >
          {option?.icon && (
            <StatusIcon iconName={option.icon} size={12} />
          )}
          <span>{option?.label || currentValue || definition.name}</span>
        </button>
        
        {isOpen && (
          <PropertyPopover
            definition={definition}
            value={currentValue as string}
            onChange={onChange}
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  }
  
  if (definition.type === 'multi_select') {
    const values = (currentValue as string[]) || [];
    
    return (
      <div className="relative inline-flex flex-wrap items-center gap-1">
        {values.map((val, idx) => {
          const option = definition.options?.find(opt => opt.value === val);
          const colors = getColorClasses(option?.color);
          
          return (
            <span
              key={idx}
              className={`
                inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                ${colors.bg} ${colors.text}
              `}
            >
              #{option?.label || val}
            </span>
          );
        })}
        
        <button
          onClick={() => setIsOpen(true)}
          className="text-gray-400 hover:text-gray-600 text-xs px-1 transition-colors"
        >
          +
        </button>
        
        {isOpen && (
          <PropertyPopover
            definition={definition}
            value={values}
            onChange={onChange}
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  }
  
  if (definition.type === 'date') {
    const dateStr = currentValue as string;
    const formatted = dateStr 
      ? new Date(dateStr).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
      : null;
    
    return (
      <div className="relative inline-block">
        <button
          onClick={() => setIsOpen(true)}
          className="
            inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            text-gray-600 hover:bg-gray-100 transition-colors
          "
        >
          <Calendar size={12} />
          {formatted || definition.name}
        </button>
        
        {isOpen && (
          <PropertyPopover
            definition={definition}
            value={currentValue as string}
            onChange={onChange}
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  }
  
  if (definition.type === 'number') {
    const numValue = currentValue as number | null;
    
    return (
      <div className="relative inline-block">
        <button
          onClick={() => setIsOpen(true)}
          className="
            inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium
            text-gray-600 hover:bg-gray-100 transition-colors
          "
        >
          {numValue !== null && numValue !== undefined ? numValue : definition.name}
        </button>
        
        {isOpen && (
          <PropertyPopover
            definition={definition}
            value={numValue}
            onChange={onChange}
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  }
  
  return null;
}
