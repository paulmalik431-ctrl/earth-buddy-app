import { Skeleton } from "@/components/ui/skeleton";

export const PageSkeleton = () => (
  <div className="min-h-screen bg-background">
    <div className="max-w-md mx-auto px-4 py-6 space-y-6">
      {/* Header skeleton */}
      <div className="bg-card rounded-2xl px-4 py-4 shadow-lg border border-border">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Skeleton className="w-8 h-8 rounded-full" />
            <Skeleton className="w-16 h-5" />
          </div>
          <div className="text-center flex-1">
            <Skeleton className="w-24 h-7 mx-auto mb-1" />
            <Skeleton className="w-20 h-3 mx-auto" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="w-10 h-10 rounded-full" />
          </div>
        </div>
      </div>

      {/* Speed tier skeleton */}
      <Skeleton className="h-12 w-full rounded-lg" />

      {/* Mining button skeleton */}
      <div className="flex flex-col items-center py-8 space-y-4">
        <Skeleton className="w-52 h-52 rounded-full" />
        <Skeleton className="w-48 h-4" />
      </div>

      {/* Streak bar skeleton */}
      <Skeleton className="h-24 w-full rounded-2xl" />

      {/* Content skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    </div>
  </div>
);

export const HeaderSkeleton = () => (
  <div className="bg-card backdrop-blur-xl rounded-2xl px-4 py-4 shadow-lg border border-border animate-pulse">
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-muted" />
        <div className="w-16 h-5 bg-muted rounded" />
      </div>
      <div className="text-center flex-1">
        <div className="w-24 h-7 bg-muted rounded mx-auto mb-1" />
        <div className="w-20 h-3 bg-muted rounded mx-auto" />
      </div>
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-full bg-muted" />
      </div>
    </div>
  </div>
);

export const BalanceSkeleton = () => (
  <div className="text-center flex-1 animate-pulse">
    <div className="w-24 h-7 bg-muted rounded mx-auto mb-1" />
    <div className="w-20 h-3 bg-muted rounded mx-auto" />
  </div>
);