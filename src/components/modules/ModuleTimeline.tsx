import { useMemo, useState, useRef } from 'react';
import { Layers, ChevronLeft, ChevronRight } from 'lucide-react';
import { useModules, useModuleStats } from '../../hooks/useModules';
import type { Module } from '../../services/moduleApi';

interface ModuleTimelineProps {
  projectId: string;
  onSelectModule?: (moduleId: string | null) => void;
  selectedModuleId?: string | null;
}

type ZoomLevel = 'week' | 'month' | 'quarter';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

function getMonthLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
}

function getDaysBetween(start: number, end: number): number {
  return Math.ceil((end - start) / DAY_MS);
}

export function ModuleTimeline({ projectId, onSelectModule, selectedModuleId }: ModuleTimelineProps) {
  const { data: modules, isLoading } = useModules(projectId);
  const [zoom, setZoom] = useState<ZoomLevel>('month');
  const timelineRef = useRef<HTMLDivElement>(null);

  // Calculate timeline range
  const { minDate, maxDate, totalDays } = useMemo(() => {
    if (!modules || modules.length === 0) {
      const now = Date.now();
      return { minDate: now - MONTH_MS, maxDate: now + MONTH_MS, totalDays: 60 };
    }

    const dates: number[] = [];
    modules.forEach((m: Module) => {
      if (m.start_date) dates.push(m.start_date);
      if (m.end_date) dates.push(m.end_date);
    });

    // Add some padding
    const min = dates.length > 0 ? Math.min(...dates) - WEEK_MS : Date.now() - MONTH_MS;
    const max = dates.length > 0 ? Math.max(...dates) + WEEK_MS : Date.now() + MONTH_MS;

    return {
      minDate: min,
      maxDate: max,
      totalDays: getDaysBetween(min, max),
    };
  }, [modules]);

  // Pixel per day based on zoom
  const pixelPerDay = useMemo(() => {
    switch (zoom) {
      case 'week': return 50;
      case 'month': return 20;
      case 'quarter': return 5;
      default: return 20;
    }
  }, [zoom]);

  const totalWidth = totalDays * pixelPerDay;
  const today = Date.now();
  const todayPosition = ((today - minDate) / DAY_MS) * pixelPerDay;

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!modules || modules.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-[#737373]">
        <Layers className="w-16 h-16 mb-4 opacity-30" />
        <p className="text-lg">No modules yet</p>
        <p className="text-sm mt-1">Create modules with dates to see them on the timeline</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#0d0d0d]">
      {/* Header with Controls */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#262626]">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-white">Timeline</h2>
          <div className="flex items-center gap-1 bg-[#1a1a1a] rounded-lg p-1">
            <button
              onClick={() => setZoom('week')}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                zoom === 'week' ? 'bg-[#262626] text-white' : 'text-[#737373] hover:text-white'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setZoom('month')}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                zoom === 'month' ? 'bg-[#262626] text-white' : 'text-[#737373] hover:text-white'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setZoom('quarter')}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                zoom === 'quarter' ? 'bg-[#262626] text-white' : 'text-[#737373] hover:text-white'
              }`}
            >
              Quarter
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => timelineRef.current?.scrollBy({ left: -200, behavior: 'smooth' })}
            className="p-1.5 text-[#737373] hover:text-white hover:bg-[#1a1a1a] rounded transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => timelineRef.current?.scrollBy({ left: 200, behavior: 'smooth' })}
            className="p-1.5 text-[#737373] hover:text-white hover:bg-[#1a1a1a] rounded transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Timeline Container */}
      <div className="flex-1 overflow-hidden relative">
        <div
          ref={timelineRef}
          className="h-full overflow-x-auto overflow-y-hidden"
          style={{ scrollBehavior: 'smooth' }}

        >
          <div
            className="relative h-full"
            style={{ width: `${totalWidth}px`, minWidth: '100%' }}
          >
            {/* Month Headers */}
            <div className="sticky top-0 h-10 border-b border-[#262626] bg-[#0d0d0d] z-10">
              {Array.from({ length: Math.ceil(totalDays / 30) }).map((_, index) => {
                const monthStart = minDate + index * 30 * DAY_MS;
                const left = index * 30 * pixelPerDay;
                return (
                  <div
                    key={index}
                    className="absolute top-0 h-full border-l border-[#262626] px-2 flex items-center"
                    style={{ left: `${left}px`, width: `${30 * pixelPerDay}px` }}
                  >
                    <span className="text-xs font-medium text-[#737373]">
                      {getMonthLabel(monthStart)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Today Line */}
            {today >= minDate && today <= maxDate && (
              <div
                className="absolute top-10 bottom-0 w-px bg-red-500 z-20"
                style={{ left: `${todayPosition}px` }}
              >
                <div className="absolute -top-1 -translate-x-1/2 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded">
                  Today
                </div>
              </div>
            )}

            {/* Module Bars */}
            <div className="relative pt-4">
              {modules.map((module: Module, index: number) => (
                <TimelineModuleBar
                  key={module.id}
                  module={module}
                  index={index}
                  minDate={minDate}
                  pixelPerDay={pixelPerDay}
                  isSelected={selectedModuleId === module.id}
                  onClick={() => onSelectModule?.(module.id)}
                />
              ))}
            </div>

            {/* Grid Lines */}
            {Array.from({ length: Math.floor(totalDays / 7) }).map((_, index) => (
              <div
                key={index}
                className="absolute top-10 bottom-0 w-px bg-[#1a1a1a]"
                style={{ left: `${index * 7 * pixelPerDay}px` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TimelineModuleBarProps {
  module: Module;
  index: number;
  minDate: number;
  pixelPerDay: number;
  isSelected: boolean;
  onClick: () => void;
}

function TimelineModuleBar({ module, index, minDate, pixelPerDay, isSelected, onClick }: TimelineModuleBarProps) {
  const { data: stats } = useModuleStats(module.id);
  const color = module.color || '#3b82f6';

  // Default to showing something even without dates
  const startDate = module.start_date || minDate + index * 7 * DAY_MS;
  const endDate = module.end_date || startDate + 14 * DAY_MS;

  const startOffset = getDaysBetween(minDate, startDate);
  const duration = getDaysBetween(startDate, endDate);

  const left = startOffset * pixelPerDay;
  const width = Math.max(duration * pixelPerDay, 100); // Minimum width

  const progressPercentage = stats?.completion_percentage || 0;

  return (
    <div
      className="absolute h-12 group cursor-pointer"
      style={{ top: `${index * 60 + 20}px`, left: `${left}px`, width: `${width}px` }}
      onClick={onClick}
    >
      {/* Bar Background */}
      <div
        className={`h-full rounded-lg border transition-all ${
          isSelected
            ? 'border-blue-500 shadow-lg shadow-blue-500/20'
            : 'border-transparent hover:border-[#404040]'
        }`}
        style={{ backgroundColor: `${color}15` }}
      >
        {/* Progress Fill */}
        <div
          className="h-full rounded-lg transition-all"
          style={{
            width: `${progressPercentage}%`,
            backgroundColor: `${color}30`,
          }}
        />

        {/* Content */}
        <div className="absolute inset-0 flex items-center px-3 gap-2">
          <div
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white truncate">
                {module.name}
              </span>
              <span className="text-xs text-[#737373] flex-shrink-0">
                {Math.round(progressPercentage)}%
              </span>
            </div>
            <div className="text-xs text-[#737373]">
              {formatDate(startDate)} - {formatDate(endDate)}
            </div>
          </div>
        </div>
      </div>

      {/* Tooltip on Hover */}
      <div className="absolute bottom-full left-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
        <div className="bg-[#1a1a1a] border border-[#262626] rounded-lg p-3 shadow-xl whitespace-nowrap">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            <span className="font-medium text-white">{module.name}</span>
          </div>
          <div className="text-xs text-[#737373] mb-2">
            {formatDate(startDate)} - {formatDate(endDate)}
          </div>
          <div className="text-xs">
            <span className="text-[#737373]">Progress: </span>
            <span className="text-white">{stats?.completed_issues || 0}/{stats?.total_issues || 0}</span>
            <span className="text-[#737373]"> ({Math.round(progressPercentage)}%)</span>
          </div>
          {module.lead && (
            <div className="text-xs text-[#737373] mt-1">
              Lead: {module.lead}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
