import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md';
  variant?: 'default' | 'ghost' | 'active';
  isLoading?: boolean;
}

/**
 * VallNotes Icon Button Component
 * 
 * Botão apenas com ícone, usado em toolbars e sidebars
 * Tamanho padrão: 30x30px (para alinhar com outros botões)
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, size = 'md', variant = 'ghost', isLoading, children, disabled, ...props }, ref) => {
    const sizes = {
      sm: 'w-[26px] h-[26px]',
      md: 'w-[30px] h-[30px]',
    };

    const iconSizes = {
      sm: 'w-3.5 h-3.5',
      md: 'w-4 h-4',
    };

    const variants = {
      default: 'bg-vn-bg-hover text-vn-text-2 hover:bg-vn-border-strong hover:text-vn-text-1',
      ghost: 'bg-transparent text-vn-text-3 hover:bg-vn-bg-hover hover:text-vn-text-2',
      active: 'bg-vn-bg-active text-vn-text-1',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-vn-md transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vn-cta focus-visible:ring-offset-2 focus-visible:ring-offset-vn-bg-app',
          'disabled:pointer-events-none disabled:opacity-50',
          sizes[size],
          variants[variant],
          className
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <svg
            className={cn('animate-spin', iconSizes[size])}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <span className={iconSizes[size]}>
            {children}
          </span>
        )}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
