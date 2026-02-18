import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import type { PropertyDefinition } from '../../types';
import { getColorClasses } from '../../utils/propertyColors';
import { StatusIcon } from './StatusIcon';

interface PropertyPopoverProps {
  definition: PropertyDefinition;
  value: string | string[] | number | null;
  onChange: (value: string | string[] | number | null) => void;
  onClose: () => void;
}

export function PropertyPopover({ definition, value, onChange, onClose }: PropertyPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  
  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [onClose]);
  
  if (definition.type === 'select') {
    const currentValue = value as string;
    
    return (
      <div
        ref={popoverRef}
        className="
          absolute z-50 mt-1 w-48 bg-white dark:bg-gray-800 
          rounded-lg shadow-lg border border-gray-200 dark:border-gray-700
          py-1 animate-in fade-in zoom-in-95 duration-100
        "
        style={{ top: '100%', left: 0 }}
      >
        <div className="px-3 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
          {definition.name}
        </div>
        
        <div className="py-1 max-h-60 overflow-y-auto">
          {definition.options?.map((option) => {
            const isSelected = option.value === currentValue;
            
            return (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  onClose();
                }}
                className="
                  w-full flex items-center justify-between px-3 py-2 text-sm
                  hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left
                "
              >
                <div className="flex items-center gap-2">
                  {option.icon && <StatusIcon iconName={option.icon} size={14} />}
                  <span className={isSelected ? 'font-medium text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}>
                    {option.label}
                  </span>
                </div>
                
                {isSelected && <Check size={14} className="text-blue-500" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  
  if (definition.type === 'multi_select') {
    const currentValues = (value as string[]) || [];
    
    return (
      <div
        ref={popoverRef}
        className="
          absolute z-50 mt-1 w-48 bg-white dark:bg-gray-800 
          rounded-lg shadow-lg border border-gray-200 dark:border-gray-700
          py-1 animate-in fade-in zoom-in-95 duration-100
        "
        style={{ top: '100%', left: 0 }}
      >
        <div className="px-3 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
          {definition.name}
        </div>
        
        <div className="py-1 max-h-60 overflow-y-auto">
          {definition.options?.map((option) => {
            const colors = getColorClasses(option.color);
            const isSelected = currentValues.includes(option.value);
            
            return (
              <button
                key={option.value}
                onClick={() => {
                  if (isSelected) {
                    onChange(currentValues.filter(v => v !== option.value));
                  } else {
                    onChange([...currentValues, option.value]);
                  }
                }}
                className="
                  w-full flex items-center justify-between px-3 py-2 text-sm
                  hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left
                "
              >
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs ${colors.bg} ${colors.text}`}>
                    #{option.label}
                  </span>
                </div>
                
                {isSelected && <Check size={14} className="text-blue-500" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  
  if (definition.type === 'date') {
    const currentDate = value as string;
    
    return (
      <div
        ref={popoverRef}
        className="
          absolute z-50 mt-1 bg-white dark:bg-gray-800 
          rounded-lg shadow-lg border border-gray-200 dark:border-gray-700
          p-3 animate-in fade-in zoom-in-95 duration-100
        "
        style={{ top: '100%', left: 0 }}
      >
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
          {definition.name}
        </div>
        
        <input
          type="date"
          value={currentDate || ''}
          onChange={(e) => {
            onChange(e.target.value || null);
            onClose();
          }}
          className="
            w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded
            bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
        />
        
        {currentDate && (
          <button
            onClick={() => {
              onChange(null);
              onClose();
            }}
            className="
              mt-2 w-full text-xs text-red-600 hover:text-red-700 
              hover:bg-red-50 dark:hover:bg-red-900/20 py-1 rounded transition-colors
            "
          >
            Remover data
          </button>
        )}
      </div>
    );
  }
  
  if (definition.type === 'number') {
    const currentNumber = value as number | null;
    
    return (
      <div
        ref={popoverRef}
        className="
          absolute z-50 mt-1 bg-white dark:bg-gray-800 
          rounded-lg shadow-lg border border-gray-200 dark:border-gray-700
          p-3 animate-in fade-in zoom-in-95 duration-100
        "
        style={{ top: '100%', left: 0 }}
      >
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
          {definition.name}
        </div>
        
        <input
          type="number"
          value={currentNumber ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            onChange(val === '' ? null : Number(val));
          }}
          onBlur={() => onClose()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onClose();
            }
          }}
          className="
            w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded
            bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
          placeholder="Digite um número..."
          autoFocus
        />
        
        {currentNumber !== null && currentNumber !== undefined && (
          <button
            onClick={() => {
              onChange(null);
              onClose();
            }}
            className="
              mt-2 w-full text-xs text-red-600 hover:text-red-700 
              hover:bg-red-50 dark:hover:bg-red-900/20 py-1 rounded transition-colors
            "
          >
            Limpar
          </button>
        )}
      </div>
    );
  }
  
  return null;
}
