import { useState } from 'react';
import { List, LayoutGrid, GanttChart } from 'lucide-react';
import { ModuleList } from './ModuleList';
import { ModuleGallery } from './ModuleGallery';
import { ModuleTimeline } from './ModuleTimeline';

type ModuleViewType = 'list' | 'gallery' | 'timeline';

interface ModuleViewSwitcherProps {
  projectId: string;
  onSelectModule?: (moduleId: string | null) => void;
  selectedModuleId?: string | null;
}

const viewTabs = [
  { id: 'list' as const, label: 'List', icon: List },
  { id: 'gallery' as const, label: 'Gallery', icon: LayoutGrid },
  { id: 'timeline' as const, label: 'Timeline', icon: GanttChart },
];

export function ModuleViewSwitcher({ projectId, onSelectModule, selectedModuleId }: ModuleViewSwitcherProps) {
  const [activeView, setActiveView] = useState<ModuleViewType>('gallery');

  return (
    <div className="h-full flex flex-col">
      {/* View Tabs */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-[#262626]">
        {viewTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
                isActive
                  ? 'bg-[#1a1a1a] text-white'
                  : 'text-[#737373] hover:text-white hover:bg-[#1a1a1a]/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* View Content */}
      <div className="flex-1 overflow-hidden">
        {activeView === 'list' && (
          <ModuleList projectId={projectId} />
        )}
        {activeView === 'gallery' && (
          <ModuleGallery
            projectId={projectId}
            onSelectModule={onSelectModule}
            selectedModuleId={selectedModuleId}
          />
        )}
        {activeView === 'timeline' && (
          <ModuleTimeline
            projectId={projectId}
            onSelectModule={onSelectModule}
            selectedModuleId={selectedModuleId}
          />
        )}
      </div>
    </div>
  );
}
