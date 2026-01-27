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
        'w-full text-left rounded-[20px] border border-border bg-card p-4 shadow-card',
        'transition-all duration-150',
        'hover:bg-muted/50 active:scale-[0.97] touch-manipulation',
        className
      )}
    >
      <div className="flex items-center gap-3">
        {/* Icon - 24px, 2px stroke with glow */}
        <div className="w-12 h-12 rounded-[14px] bg-primary/10 flex items-center justify-center flex-shrink-0">
          <TreePine className="w-6 h-6 text-primary icon-glow" strokeWidth={2} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-foreground text-sm truncate">
                {title}
              </h3>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="text-primary font-semibold tabular-nums">{impactValue}</span> {impactLabel}
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" strokeWidth={2} />
          </div>
        </div>
      </div>
    </button>
  );
});

FeaturedProjectCard.displayName = 'FeaturedProjectCard';
