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
        'w-full text-left card-premium p-3',
        'transition-all duration-200',
        'hover:shadow-md active:scale-[0.99]',
        className
      )}
    >
      <div className="flex items-center gap-3">
        {/* Icon/Thumbnail */}
        <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          <TreePine className="w-5 h-5 text-primary" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-medium text-foreground text-sm truncate">
                {title}
              </h3>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="text-primary font-semibold">{impactValue}</span> {impactLabel}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          </div>
        </div>
      </div>
    </button>
  );
});

FeaturedProjectCard.displayName = 'FeaturedProjectCard';
