import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface ProgressCircleProps extends HTMLAttributes<HTMLDivElement> {
  progress: number; // 0-100
  size?: number;
  strokeWidth?: number;
  showText?: boolean;
}

/**
 * VallNotes Progress Circle Component v4
 * 
 * Círculo de progresso SVG para módulos e ciclos
 * 
 * Fórmula para stroke-dasharray:
 * - Circunferência = 2 × π × radius (ex: 2 × π × 11 ≈ 69.11)
 * - Arco preenchido = circunferência × (percentual / 100)
 * - Ex: 25% → stroke-dasharray="17.27 69.11"
 * 
 * @example
 * <ProgressCircle progress={25} />
 * <ProgressCircle progress={68} showText={false} />
 * <ProgressCircle progress={100} />
 */
export const ProgressCircle = forwardRef<HTMLDivElement, ProgressCircleProps>(
  ({ 
    progress, 
    size = 28, 
    strokeWidth = 2.5, 
    showText = true,
    className,
    ...props 
  }, ref) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (progress / 100) * circumference;
    
    const isComplete = progress >= 100;

    return (
      <div
        ref={ref}
        className={cn(
          'prog-circle',
          className
        )}
        style={{ width: size, height: size }}
        {...props}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ transform: 'rotate(-90deg)' }}
        >
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bd-strong)"
            strokeWidth={strokeWidth}
          />
          {/* Progress circle */}
          {!isComplete && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--s-done)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-300 ease-out"
            />
          )}
          {/* Complete circle */}
          {isComplete && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--s-done)"
              strokeWidth={strokeWidth}
            />
          )}
        </svg>
        {/* Text */}
        {showText && (
          <span
            className={cn(
              'prog-circle-text',
              isComplete && 'text-[var(--s-done)]'
            )}
          >
            {isComplete ? '✓' : `${Math.round(progress)}%`}
          </span>
        )}
      </div>
    );
  }
);

ProgressCircle.displayName = 'ProgressCircle';
