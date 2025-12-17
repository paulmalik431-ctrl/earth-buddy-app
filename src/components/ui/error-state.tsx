import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from './button';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  variant?: 'default' | 'network' | 'minimal';
  children?: ReactNode;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An unexpected error occurred. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  variant = 'default',
  children,
  className,
}: ErrorStateProps) {
  const Icon = variant === 'network' ? WifiOff : AlertTriangle;

  if (variant === 'minimal') {
    return (
      <div
        className={cn(
          'flex items-center justify-center gap-2 py-4 px-3 text-sm text-destructive',
          className
        )}
      >
        <AlertTriangle className="h-4 w-4" />
        <span>{title}</span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="underline underline-offset-2 hover:no-underline"
          >
            {retryLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 px-4 text-center',
        'animate-fade-in',
        className
      )}
    >
      <div className="mb-4 rounded-full bg-destructive/10 p-4">
        <Icon className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">
        {description}
      </p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          {retryLabel}
        </Button>
      )}
      {children}
    </div>
  );
}
