import { Skeleton, SkeletonAvatar } from "@/components/ui/skeleton";

/** Home/Dashboard tab skeleton */
export const HomeSkeleton = () => (
  <div className="min-h-screen bg-background pb-24 container-app py-4 space-y-4 animate-fade-in">
    {/* Header */}
    <div className="bg-card rounded-xl p-4">
      <div className="flex items-center justify-between">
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
    
    {/* Stats row */}
    <div className="grid grid-cols-3 gap-3">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-card rounded-xl p-3 h-20">
          <Skeleton className="w-10 h-5 mb-2" />
          <Skeleton className="w-14 h-3" />
        </div>
      ))}
    </div>
    
    {/* Mining button placeholder */}
    <div className="flex justify-center py-6">
      <Skeleton variant="circular" className="w-40 h-40" />
    </div>
    
    {/* Content cards */}
    <div className="space-y-3">
      {[1, 2].map(i => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  </div>
);

/** Wallet tab skeleton */
export const WalletSkeleton = () => (
  <div className="min-h-screen bg-background pb-24 container-app py-4 space-y-4 animate-fade-in">
    {/* Balance card */}
    <div className="bg-card rounded-xl p-6">
      <Skeleton className="w-20 h-4 mb-2" />
      <Skeleton className="w-32 h-10 mb-4" />
      <div className="flex gap-2">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <Skeleton className="h-10 flex-1 rounded-lg" />
      </div>
    </div>
    
    {/* Stats */}
    <div className="grid grid-cols-2 gap-3">
      {[1, 2].map(i => (
        <div key={i} className="bg-card rounded-xl p-4">
          <Skeleton className="w-16 h-3 mb-2" />
          <Skeleton className="w-20 h-6" />
        </div>
      ))}
    </div>
    
    {/* Transactions */}
    <Skeleton className="w-24 h-5 mb-2" />
    <div className="space-y-2">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="bg-card rounded-lg p-3 flex items-center gap-3">
          <Skeleton variant="circular" className="w-10 h-10" />
          <div className="flex-1">
            <Skeleton className="w-24 h-4 mb-1" />
            <Skeleton className="w-16 h-3" />
          </div>
          <Skeleton className="w-16 h-4" />
        </div>
      ))}
    </div>
  </div>
);

/** Team/Leaderboard tab skeleton */
export const TeamSkeleton = () => (
  <div className="min-h-screen bg-background pb-24 container-app py-4 space-y-4 animate-fade-in">
    {/* Header */}
    <div className="flex items-center justify-between">
      <Skeleton className="w-24 h-7" />
      <Skeleton className="w-20 h-8 rounded-lg" />
    </div>
    
    {/* Tab buttons */}
    <div className="flex gap-2">
      {[1, 2, 3].map(i => (
        <Skeleton key={i} className="h-9 flex-1 rounded-lg" />
      ))}
    </div>
    
    {/* Podium */}
    <div className="flex items-end justify-center gap-2 py-4">
      <Skeleton className="w-20 h-24 rounded-t-xl" />
      <Skeleton className="w-24 h-32 rounded-t-xl" />
      <Skeleton className="w-20 h-20 rounded-t-xl" />
    </div>
    
    {/* List */}
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="bg-card rounded-lg p-3 flex items-center gap-3">
          <Skeleton className="w-6 h-6" />
          <SkeletonAvatar size="sm" />
          <div className="flex-1">
            <Skeleton className="w-20 h-4 mb-1" />
            <Skeleton className="w-14 h-3" />
          </div>
          <Skeleton className="w-12 h-5" />
        </div>
      ))}
    </div>
  </div>
);

/** Hub/Gigs tab skeleton */
export const HubSkeleton = () => (
  <div className="min-h-screen bg-background pb-24 container-app py-4 space-y-4 animate-fade-in">
    {/* Header */}
    <div className="flex items-center justify-between">
      <Skeleton className="w-20 h-7" />
      <Skeleton className="w-16 h-8 rounded-lg" />
    </div>
    
    {/* Categories */}
    <div className="flex gap-2 overflow-hidden">
      {[1, 2, 3, 4].map(i => (
        <Skeleton key={i} className="h-8 w-20 rounded-full flex-shrink-0" />
      ))}
    </div>
    
    {/* Gig cards */}
    <div className="space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-card rounded-xl overflow-hidden">
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="p-4 space-y-2">
            <Skeleton className="w-3/4 h-5" />
            <Skeleton className="w-full h-3" />
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="w-16 h-4" />
              <Skeleton className="w-20 h-8 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Settings tab skeleton */
export const SettingsSkeleton = () => (
  <div className="min-h-screen bg-background pb-24 container-app py-4 space-y-4 animate-fade-in">
    {/* Profile card */}
    <div className="bg-card rounded-xl p-4">
      <div className="flex items-center gap-4">
        <Skeleton variant="circular" className="w-16 h-16" />
        <div className="flex-1">
          <Skeleton className="w-32 h-5 mb-1" />
          <Skeleton className="w-24 h-3" />
        </div>
        <Skeleton className="w-8 h-8 rounded-lg" />
      </div>
    </div>
    
    {/* Settings groups */}
    {[1, 2, 3].map(group => (
      <div key={group} className="space-y-1">
        <Skeleton className="w-24 h-4 mb-2" />
        <div className="bg-card rounded-xl overflow-hidden">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex items-center justify-between p-4 border-b border-border last:border-0">
              <div className="flex items-center gap-3">
                <Skeleton className="w-5 h-5" />
                <Skeleton className="w-24 h-4" />
              </div>
              <Skeleton className="w-8 h-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);
