import { cn } from '@/lib/utils';

interface SessionIndicatorProps {
  sessionNumber: 1 | 2;
  isActive: boolean;
  className?: string;
}

/**
 * Visual indicator showing current mining session (1 of 2 or 2 of 2)
 */
export const SessionIndicator = ({ sessionNumber, isActive, className }: SessionIndicatorProps) => {
  return (
    <div className={cn(
      'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium',
      'border transition-colors',
      isActive 
        ? 'bg-primary/10 text-primary border-primary/30' 
        : 'bg-muted/30 text-muted-foreground border-border/40',
      className
    )}>
      {/* Session dots */}
      <div className="flex items-center gap-1">
        <div className={cn(
          'w-2 h-2 rounded-full transition-colors',
          sessionNumber >= 1 
            ? (isActive ? 'bg-primary' : 'bg-primary/50') 
            : 'bg-muted-foreground/30'
        )} />
        <div className={cn(
          'w-2 h-2 rounded-full transition-colors',
          sessionNumber >= 2 
            ? (isActive ? 'bg-primary' : 'bg-primary/50') 
            : 'bg-muted-foreground/30'
        )} />
      </div>
      
      {/* Text label */}
      <span>
        Session {sessionNumber} of 2
      </span>
    </div>
  );
};

export default SessionIndicator;
