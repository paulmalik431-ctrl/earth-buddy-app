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
        'w-full text-left card-premium p-4',
        'transition-all duration-200',
        'hover:shadow-lg active:scale-[0.99]',
        className
      )}
    >
      <div className="flex items-start gap-4">
        {/* Icon/Thumbnail */}
        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <TreePine className="w-7 h-7 text-primary" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-foreground text-sm mb-0.5 truncate">
                {title}
              </h3>
              <p className="text-xs text-muted-foreground">
                {description}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
          </div>

          {/* Impact stat */}
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-primary">{impactValue}</span>
            <span className="text-xs text-muted-foreground">{impactLabel}</span>
          </div>
        </div>
      </div>
    </button>
  );
});

FeaturedProjectCard.displayName = 'FeaturedProjectCard';
