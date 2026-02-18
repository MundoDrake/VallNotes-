import { useState } from 'react';
import { X, Settings, Layers, List, Calendar } from 'lucide-react';
import type { VallNotesConfig, VallNotesProperty, VallNotesModule, VallNotesCycle } from '../../types';
import { PropertyEditor } from '../properties/PropertyEditor';
import { ModuleManager } from '../modules/ModuleManager';
import { CycleManager } from '../cycles/CycleManager';

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: VallNotesConfig;
  onSave: (updates: Partial<VallNotesConfig>) => void;
}

type Tab = 'properties' | 'modules' | 'cycles';

export function ProjectSettingsModal({ isOpen, onClose, config, onSave }: ProjectSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>('properties');
  const [properties, setProperties] = useState<VallNotesProperty[]>(config.properties || []);
  const [modules, setModules] = useState<VallNotesModule[]>(config.modules || []);
  const [cycles, setCycles] = useState<VallNotesCycle[]>(config.cycles || []);
  const [name, setName] = useState(config.name);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({
      name: name.trim(),
      properties,
      modules,
      cycles,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-500" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Configurações do Project
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('properties')}
            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors
              ${activeTab === 'properties'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
          >
            <List className="w-4 h-4" />
            Propriedades
            <span className="ml-1 text-xs text-gray-400">({properties.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors
              ${activeTab === 'modules'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
          >
            <Layers className="w-4 h-4" />
            Modules
            <span className="ml-1 text-xs text-gray-400">({modules.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('cycles')}
            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors
              ${activeTab === 'cycles'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
          >
            <Calendar className="w-4 h-4" />
            Cycles
            <span className="ml-1 text-xs text-gray-400">({cycles.length})</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'properties' ? (
            <div className="space-y-6">
              {/* Nome do Project */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nome do Project
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 
                           dark:border-gray-600 rounded-lg text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Propriedades */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Propriedades
                  </label>
                  <span className="text-xs text-gray-500">
                    {properties.length} {properties.length === 1 ? 'propriedade' : 'propriedades'}
                  </span>
                </div>
                <PropertyEditor
                  properties={properties}
                  onChange={setProperties}
                />
              </div>

              {/* Info */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  As propriedades definem os campos disponíveis para cada work item neste project.
                  Você pode usar diferentes tipos: seleção, texto, número, data, etc.
                </p>
              </div>
            </div>
          ) : activeTab === 'modules' ? (
            <div className="space-y-6">
              {/* Modules */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Modules
                    </label>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Agrupe work items tematicamente. Um item pode pertencer a múltiplos modules.
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {modules.length} {modules.length === 1 ? 'module' : 'modules'}
                  </span>
                </div>
                <ModuleManager
                  modules={modules}
                  onChange={setModules}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Cycles */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Cycles
                    </label>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Organize work items em sprints ou períodos de tempo. Cada item pertence a no máximo um cycle.
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {cycles.length} {cycles.length === 1 ? 'cycle' : 'cycles'}
                  </span>
                </div>
                <CycleManager
                  cycles={cycles}
                  onChange={setCycles}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 
                     dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                     disabled:dark:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}
