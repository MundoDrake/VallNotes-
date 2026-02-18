import { forwardRef, type InputHTMLAttributes } from 'react';
import { Search } from 'iconoir-react';
import { cn } from '../../utils/cn';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onSearch?: (value: string) => void;
}

/**
 * VallNotes Search Input Component
 * 
 * Input de busca com ícone de lupa
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, onSearch, onChange, ...props }, ref) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && onSearch) {
        onSearch(e.currentTarget.value);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
    };

    return (
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vn-text-3 pointer-events-none" />
        <input
          ref={ref}
          type="text"
          className={cn(
            'flex h-9 w-full rounded-vn-md border bg-vn-bg-card pl-9 pr-3 py-1 text-sm text-vn-text-1',
            'placeholder:text-vn-text-3',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vn-cta focus-visible:ring-offset-2 focus-visible:ring-offset-vn-bg-app',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'border-vn-border focus-visible:border-vn-cta',
            className
          )}
          onKeyDown={handleKeyDown}
          onChange={handleChange}
          {...props}
        />
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
