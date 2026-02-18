import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cta' | 'secondary' | 'ghost' | 'danger' | 'icon';
  size?: 'sm' | 'md';
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isActive?: boolean;
}

/**
 * VallNotes Button Component v4
 * 
 * Segue o design system v4 com CSS variables e altura padronizada de 30px
 * 
 * Regras:
 * - CTA: apenas UM por toolbar/modal
 * - Todos os botões na toolbar têm height: 30px
 * - Ícones usam Iconoir: <i className="iconoir-*"></i>
 * 
 * @example
 * // CTA primário
 * <Button variant="cta">
 *   <i className="iconoir-plus"></i>
 *   Adicionar item
 * </Button>
 * 
 * // Secundário
 * <Button variant="secondary">
 *   <i className="iconoir-settings"></i>
 *   Exibir
 * </Button>
 * 
 * // Ghost (cancelar, descartar)
 * <Button variant="ghost">Cancelar</Button>
 * 
 * // Danger
 * <Button variant="danger">Deletar</Button>
 * 
 * // Icon-only (30x30px)
 * <Button variant="icon">
 *   <i className="iconoir-xmark"></i>
 * </Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    className, 
    variant = 'cta', 
    size = 'md', 
    isLoading, 
    leftIcon,
    rightIcon,
    isActive,
    children,
    disabled,
    ...props 
  }, ref) => {
    const baseStyles = 'font-medium transition-all duration-150 focus-visible:outline-none';
    
    const variants = {
      cta: 'btn-cta',
      secondary: 'btn-sec',
      ghost: 'btn-ghost',
      danger: 'btn-danger',
      icon: 'btn-icon',
    };

    const sizeStyles = size === 'sm' ? 'btn-sm' : '';

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizeStyles,
          isActive && variant === 'icon' && 'text-[var(--tx-2)] bg-[var(--bg-active)]',
          className
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin h-4 w-4"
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
        )}
        {!isLoading && leftIcon}
        {children && <span className="leading-none">{children}</span>}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';

/**
 * View Tab Component
 * 
 * Botão de view switcher na toolbar (sem borda, ghost)
 * 
 * @example
 * <ViewTab isActive={view === 'list'} title="Lista">
 *   <i className="iconoir-list"></i>
 * </ViewTab>
 */
export interface ViewTabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
  title?: string;
}

export const ViewTab = forwardRef<HTMLButtonElement, ViewTabProps>(
  ({ isActive, title, className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        title={title}
        className={cn(
          'vt',
          isActive && 'active',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

ViewTab.displayName = 'ViewTab';
