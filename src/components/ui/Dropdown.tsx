import { useState, useRef, useEffect, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  onClick: () => void;
}

interface DropdownSection {
  title?: string;
  items: DropdownItem[];
}

export interface DropdownProps {
  trigger: ReactNode;
  sections: DropdownSection[];
  align?: 'left' | 'right';
  className?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * VallNotes Dropdown Component
 * 
 * Dropdown menu com seções, ícones e atalhos
 */
export function Dropdown({
  trigger,
  sections,
  align = 'right',
  className,
  isOpen: controlledOpen,
  onOpenChange,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const open = controlledOpen !== undefined ? controlledOpen : isOpen;
  const setOpen = onOpenChange || setIsOpen;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, setOpen]);

  return (
    <div ref={dropdownRef} className={cn('relative inline-block', className)}>
      <div onClick={() => setOpen(!open)} className="cursor-pointer">
        {trigger}
      </div>
      
      {open && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-56 rounded-vn-md bg-vn-bg-card border border-vn-border shadow-vn-md',
            'animate-fade-in',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {sections.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              {section.title && (
                <div className="px-3 py-2 text-xs font-medium text-vn-text-3 uppercase tracking-wider">
                  {section.title}
                </div>
              )}
              <div className="py-1">
                {section.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (!item.disabled) {
                        item.onClick();
                        setOpen(false);
                      }
                    }}
                    disabled={item.disabled}
                    className={cn(
                      'w-full flex items-center gap-2 px-3 py-2 text-sm text-vn-text-2',
                      'hover:bg-vn-bg-hover hover:text-vn-text-1',
                      'focus:bg-vn-bg-hover focus:outline-none',
                      item.disabled && 'opacity-50 cursor-not-allowed hover:bg-transparent'
                    )}
                  >
                    {item.icon && <span className="w-4 h-4">{item.icon}</span>}
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.shortcut && (
                      <span className="text-xs text-vn-text-3">
                        {item.shortcut}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {sectionIndex < sections.length - 1 && (
                <div className="border-t border-vn-border my-1" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
