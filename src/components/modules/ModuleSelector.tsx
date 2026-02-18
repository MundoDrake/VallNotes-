import { useState, useRef, useEffect } from 'react';
import { Layers, X, ChevronDown } from 'lucide-react';
import { useModules } from '../../hooks/useModules';
import type { Module } from '../../services/moduleApi';

interface ModuleSelectorProps {
  projectId: string;
  selectedModuleId: string | null;
  onChange: (moduleId: string | null) => void;
  disabled?: boolean;
}

export function ModuleSelector({ projectId, selectedModuleId, onChange, disabled }: ModuleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: modules, isLoading } = useModules(projectId);
  
  const selectedModule = modules?.find(m => m.id === selectedModuleId);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isLoading) {
    return (
      <div className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-[#737373] text-sm">
        Loading modules...
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-sm transition-colors ${
          disabled 
            ? 'opacity-50 cursor-not-allowed' 
            : 'hover:border-[#404040] cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[#737373] flex-shrink-0" />
          {selectedModule ? (
            <div className="flex items-center gap-2 min-w-0">
              <div 
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: selectedModule.color || '#3b82f6' }}
              />
              <span className="text-white truncate">{selectedModule.name}</span>
            </div>
          ) : (
            <span className="text-[#737373]">Select a module...</span>
          )}
        </div>
        
        <div className="flex items-center gap-1 flex-shrink-0">
          {selectedModuleId && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="p-0.5 text-[#737373] hover:text-white rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-[#737373] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[#141414] border border-[#262626] rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
          {/* No Module Option */}
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
              selectedModuleId === null
                ? 'bg-blue-600/20 text-blue-400'
                : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>No Module</span>
          </button>

          {/* Divider */}
          {modules && modules.length > 0 && (
            <div className="border-t border-[#262626] my-1" />
          )}

          {/* Module Options */}
          {modules?.map((module: Module) => (
            <button
              key={module.id}
              type="button"
              onClick={() => {
                onChange(module.id);
                setIsOpen(false);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
                selectedModuleId === module.id
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
              }`}
            >
              <div 
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: module.color || '#3b82f6' }}
              />
              <span className="truncate">{module.name}</span>
            </button>
          ))}

          {modules?.length === 0 && (
            <div className="px-3 py-2 text-sm text-[#737373]">
              No modules available
            </div>
          )}
        </div>
      )}
    </div>
  );
}
