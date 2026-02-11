import { ChevronRight, Home } from 'lucide-react';
import type { BreadcrumbItem } from '../../utils/breadcrumbs';

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onNavigate: (relativePath: string) => void;
}

export function Breadcrumb({ items, onNavigate }: BreadcrumbProps) {
  if (items.length === 0) return null;

  return (
    <nav className="flex items-center gap-1 text-sm overflow-x-auto whitespace-nowrap">
      {items.map((item, index) => (
        <span key={item.relativePath || 'root'} className="flex items-center flex-shrink-0">
          {index > 0 && (
            <ChevronRight className="w-4 h-4 text-gray-400 mx-1 flex-shrink-0" />
          )}
          
          {item.isLast ? (
            <span className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
              {index === 0 && <Home className="w-3.5 h-3.5" />}
              {item.name}
            </span>
          ) : (
            <button
              onClick={() => onNavigate(item.relativePath)}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 
                       dark:hover:text-gray-200 hover:underline transition-colors
                       flex items-center gap-1"
            >
              {index === 0 && <Home className="w-3.5 h-3.5" />}
              {item.name}
            </button>
          )}
        </span>
      ))}
    </nav>
  );
}
