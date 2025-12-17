import { cn } from "@/lib/utils"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Use shimmer animation instead of pulse */
  shimmer?: boolean
  /** Shape variant */
  variant?: 'default' | 'circular' | 'text'
}

function Skeleton({
  className,
  shimmer = true,
  variant = 'default',
  ...props
}: SkeletonProps) {
  const variants = {
    default: 'rounded-lg',
    circular: 'rounded-full',
    text: 'rounded h-4 w-3/4',
  }

  return (
    <div
      className={cn(
        'bg-[hsl(var(--skeleton))]',
        variants[variant],
        shimmer ? 'skeleton-shimmer' : 'animate-skeleton',
        className
      )}
      {...props}
    />
  )
}

// Pre-built skeleton patterns
function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  )
}

function SkeletonAvatar({ className, size = 'default' }: { className?: string; size?: 'sm' | 'default' | 'lg' }) {
  const sizes = {
    sm: 'h-8 w-8',
    default: 'h-10 w-10',
    lg: 'h-12 w-12',
  }
  return <Skeleton variant="circular" className={cn(sizes[size], className)} />
}

function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn('h-4', i === lines - 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  )
}

function SkeletonButton({ className, size = 'default' }: { className?: string; size?: 'sm' | 'default' | 'lg' }) {
  const sizes = {
    sm: 'h-9 w-20',
    default: 'h-10 w-24',
    lg: 'h-12 w-32',
  }
  return <Skeleton className={cn(sizes[size], 'rounded-lg', className)} />
}

export { Skeleton, SkeletonCard, SkeletonAvatar, SkeletonText, SkeletonButton }
