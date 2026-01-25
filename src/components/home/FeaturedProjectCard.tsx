import { memo } from 'react';
import { ArrowRight, TreePine } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeaturedProjectCardProps {
  title?: string;
  description?: string;
  impactValue?: string;
  impactLabel?: string;
  onClick?: () => void;
  className?: string;
}

export const FeaturedProjectCard = memo(({
  title = 'Amazon Rainforest Protection',
  description = 'Help protect critical ecosystems',
  impactValue = '2.3M',
  impactLabel = 'tons CO₂ offset',
  onClick,
  className,
}: FeaturedProjectCardProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-md border border-border/50 bg-card p-2.5',
        'transition-all duration-150',
        'hover:bg-muted/50 active:scale-[0.99] touch-manipulation',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        {/* Icon */}
        <div className="w-9 h-9 rounded-md bg-primary/5 flex items-center justify-center flex-shrink-0">
          <TreePine className="w-4 h-4 text-primary" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-medium text-foreground text-xs truncate">
                {title}
              </h3>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <span className="text-primary font-medium">{impactValue}</span> {impactLabel}
              </p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
          </div>
        </div>
      </div>
    </button>
  );
});

FeaturedProjectCard.displayName = 'FeaturedProjectCard';
