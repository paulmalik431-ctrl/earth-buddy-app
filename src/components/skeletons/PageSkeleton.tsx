import { Skeleton, SkeletonAvatar, SkeletonText } from "@/components/ui/skeleton";

export const PageSkeleton = () => (
  <div className="min-h-screen bg-background pb-24">
    <div className="container-app py-4 space-y-6">
      {/* Header skeleton */}
      <HeaderSkeleton />

      {/* Speed tier skeleton */}
      <Skeleton className="h-12 w-full" />

      {/* Mining button skeleton */}
      <div className="flex flex-col items-center py-8 space-y-4">
        <Skeleton variant="circular" className="w-48 h-48" />
        <Skeleton className="w-40 h-4" />
      </div>

      {/* Streak bar skeleton */}
      <Skeleton className="h-20 w-full" />

      {/* Stats skeleton */}
      <StatsSkeleton />

      {/* Content skeleton */}
      <ContentSkeleton />
    </div>
    
    {/* Bottom nav skeleton */}
    <BottomNavSkeleton />
  </div>
);

export const HeaderSkeleton = () => (
  <div className="bg-card rounded-xl p-4 shadow-card">
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <SkeletonAvatar />
        <Skeleton className="w-20 h-5" />
      </div>
      <div className="text-center flex-1">
        <Skeleton className="w-24 h-7 mx-auto mb-1" />
        <Skeleton className="w-16 h-3 mx-auto" />
      </div>
      <SkeletonAvatar />
    </div>
  </div>
);

export const BalanceSkeleton = () => (
  <div className="text-center flex-1">
    <Skeleton className="w-24 h-7 mx-auto mb-1" />
    <Skeleton className="w-16 h-3 mx-auto" />
  </div>
);

export const StatsSkeleton = () => (
  <div className="grid grid-cols-3 gap-3">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="bg-card rounded-xl p-4 text-center">
        <Skeleton className="w-12 h-6 mx-auto mb-2" />
        <Skeleton className="w-16 h-3 mx-auto" />
      </div>
    ))}
  </div>
);

export const ContentSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-4">
    <Skeleton className="h-6 w-32" />
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="bg-card rounded-xl p-4">
        <div className="flex gap-3">
          <Skeleton className="w-16 h-16 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const BottomNavSkeleton = () => (
  <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border safe-bottom">
    <div className="flex items-center justify-around h-16 max-w-md mx-auto">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <Skeleton className="w-6 h-6" />
          <Skeleton className="w-10 h-2" />
        </div>
      ))}
    </div>
  </div>
);

export const CardSkeleton = () => (
  <div className="bg-card rounded-xl p-4 space-y-3">
    <div className="flex items-center gap-3">
      <SkeletonAvatar />
      <div className="flex-1">
        <Skeleton className="h-4 w-24 mb-1" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
    <SkeletonText lines={2} />
  </div>
);

export const ListSkeleton = ({ items = 5 }: { items?: number }) => (
  <div className="space-y-3">
    {[...Array(items)].map((_, i) => (
      <div key={i} className="flex items-center gap-3 p-3 bg-card rounded-lg">
        <SkeletonAvatar size="sm" />
        <div className="flex-1">
          <Skeleton className="h-4 w-3/4 mb-1" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-8 w-16 rounded-lg" />
      </div>
    ))}
  </div>
);

export const GigsSkeleton = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-8 w-20 rounded-lg" />
    </div>
    {[...Array(3)].map((_, i) => (
      <div key={i} className="bg-card rounded-xl overflow-hidden">
        <Skeleton className="h-32 w-full" />
        <div className="p-4 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <div className="flex items-center justify-between pt-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </div>
      </div>
    ))}
  </div>
);
