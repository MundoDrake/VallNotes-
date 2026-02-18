import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'away' | 'busy';
}

/**
 * VallNotes Avatar Component
 * 
 * Avatar com fallback de iniciais e indicador de status
 */
export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, fallback, size = 'md', status, ...props }, ref) => {
    const sizes = {
      xs: 'w-6 h-6 text-[10px]',
      sm: 'w-8 h-8 text-xs',
      md: 'w-10 h-10 text-sm',
      lg: 'w-12 h-12 text-base',
      xl: 'w-16 h-16 text-lg',
    };

    const statusColors = {
      online: 'bg-vn-accent-green',
      offline: 'bg-vn-text-3',
      away: 'bg-vn-accent-amber',
      busy: 'bg-vn-accent-red',
    };

    const getFallback = () => {
      if (fallback) return fallback.slice(0, 2).toUpperCase();
      if (alt) return alt.slice(0, 2).toUpperCase();
      return '??';
    };

    return (
      <div
        ref={ref}
        className={cn('relative inline-block', className)}
        {...props}
      >
        <div
          className={cn(
            'relative flex items-center justify-center rounded-full overflow-hidden bg-vn-accent-blue text-white font-medium',
            sizes[size]
          )}
        >
          {src ? (
            <img
              src={src}
              alt={alt}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : null}
          <span className={cn(src && 'absolute inset-0 flex items-center justify-center')}>
            {getFallback()}
          </span>
        </div>
        {status && (
          <span
            className={cn(
              'absolute bottom-0 right-0 block rounded-full ring-2 ring-vn-bg-card',
              statusColors[status],
              size === 'xs' ? 'w-1.5 h-1.5' :
              size === 'sm' ? 'w-2 h-2' :
              size === 'md' ? 'w-2.5 h-2.5' :
              size === 'lg' ? 'w-3 h-3' : 'w-4 h-4'
            )}
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
}

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(
  ({ className, children, max, ...props }, ref) => {
    const childrenArray = Array.isArray(children) ? children : [children];
    const visibleChildren = max ? childrenArray.slice(0, max) : childrenArray;
    const remainingCount = max ? Math.max(0, childrenArray.length - max) : 0;

    return (
      <div ref={ref} className={cn('flex -space-x-2', className)} {...props}>
        {visibleChildren}
        {remainingCount > 0 && (
          <div className="relative inline-flex items-center justify-center w-8 h-8 rounded-full bg-vn-bg-hover text-vn-text-2 text-xs font-medium ring-2 ring-vn-bg-card">
            +{remainingCount}
          </div>
        )}
      </div>
    );
  }
);

AvatarGroup.displayName = 'AvatarGroup';
