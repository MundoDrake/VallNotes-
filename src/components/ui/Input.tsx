import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  helperText?: string;
}

/**
 * VallNotes Input Component
 * 
 * Input base do design system
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, helperText, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-vn-md border bg-vn-bg-card px-3 py-1 text-sm text-vn-text-1',
            'placeholder:text-vn-text-3',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vn-cta focus-visible:ring-offset-2 focus-visible:ring-offset-vn-bg-app',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error 
              ? 'border-vn-accent-red focus-visible:ring-vn-accent-red' 
              : 'border-vn-border focus-visible:border-vn-cta focus-visible:ring-vn-cta',
            className
          )}
          {...props}
        />
        {helperText && (
          <p className={cn(
            'mt-1.5 text-xs',
            error ? 'text-vn-accent-red' : 'text-vn-text-3'
          )}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
