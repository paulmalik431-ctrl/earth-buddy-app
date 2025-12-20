import { memo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Snowflake, Plus, Loader2, Gift } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface StreakFreezeCardProps {
  freezesAvailable: number;
  maxFreezes?: number;
  onEarnFreeze: () => Promise<boolean>;
  isLoading?: boolean;
  className?: string;
}

const MAX_FREEZES = 2;

export const StreakFreezeCard = memo(({
  freezesAvailable,
  maxFreezes = MAX_FREEZES,
  onEarnFreeze,
  isLoading = false,
  className,
}: StreakFreezeCardProps) => {
  const [showEarnDialog, setShowEarnDialog] = useState(false);
  const [isEarning, setIsEarning] = useState(false);
  
  const canEarnMore = freezesAvailable < maxFreezes;
  
  const handleEarnFreeze = async () => {
    setIsEarning(true);
    try {
      const success = await onEarnFreeze();
      if (success) {
        setShowEarnDialog(false);
      }
    } finally {
      setIsEarning(false);
    }
  };

  return (
    <>
      <div className={cn(
        'p-4 rounded-2xl border',
        'bg-gradient-to-br from-sky-500/10 via-cyan-500/5 to-blue-500/10',
        'border-sky-500/20',
        className
      )}>
        <div className="flex items-center justify-between">
          {/* Freeze info */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-sky-500/20 flex items-center justify-center">
                <Snowflake className="w-5 h-5 text-sky-400" />
              </div>
              {freezesAvailable > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center justify-center"
                >
                  {freezesAvailable}
                </motion.div>
              )}
            </div>
            
            <div>
              <h4 className="text-sm font-semibold text-foreground">Streak Freezes</h4>
              <p className="text-xs text-muted-foreground">
                {freezesAvailable === 0 
                  ? 'No freezes available' 
                  : `${freezesAvailable}/${maxFreezes} freeze${freezesAvailable > 1 ? 's' : ''} ready`
                }
              </p>
            </div>
          </div>
          
          {/* Earn button */}
          {canEarnMore && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEarnDialog(true)}
              disabled={isLoading}
              className="border-sky-500/30 text-sky-600 hover:bg-sky-500/10 hover:text-sky-500"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-1" />
                  Earn
                </>
              )}
            </Button>
          )}
        </div>
        
        {/* Freeze slots */}
        <div className="flex gap-2 mt-3">
          {Array.from({ length: maxFreezes }).map((_, i) => (
            <motion.div
              key={i}
              initial={false}
              animate={{
                scale: i < freezesAvailable ? [1, 1.1, 1] : 1,
                opacity: i < freezesAvailable ? 1 : 0.3,
              }}
              transition={{ duration: 0.3 }}
              className={cn(
                'flex-1 h-2 rounded-full',
                i < freezesAvailable 
                  ? 'bg-gradient-to-r from-sky-400 to-cyan-400' 
                  : 'bg-muted/50'
              )}
            />
          ))}
        </div>
        
        {/* Info text */}
        <p className="text-2xs text-muted-foreground mt-3">
          Freezes automatically protect your streak when you miss a day
        </p>
      </div>

      {/* Earn freeze dialog */}
      <Dialog open={showEarnDialog} onOpenChange={setShowEarnDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Snowflake className="w-5 h-5 text-sky-500" />
              Earn Streak Freeze
            </DialogTitle>
            <DialogDescription>
              Watch a short video to earn a streak freeze. Freezes automatically protect your streak if you miss a day.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 pt-4">
            {/* Current freeze count */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
              <span className="text-sm text-muted-foreground">Current freezes</span>
              <span className="text-sm font-semibold">{freezesAvailable}/{maxFreezes}</span>
            </div>
            
            {/* How it works */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium">How freezes work:</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li className="flex items-start gap-2">
                  <span className="text-sky-500">•</span>
                  <span>Freezes are used automatically when you miss a day</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-sky-500">•</span>
                  <span>Your streak stays intact, but no progress is made</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-sky-500">•</span>
                  <span>You can store up to {maxFreezes} freezes at a time</span>
                </li>
              </ul>
            </div>
            
            <Button
              onClick={handleEarnFreeze}
              disabled={isEarning}
              className="w-full bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600"
            >
              {isEarning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Earning...
                </>
              ) : (
                <>
                  <Gift className="w-4 h-4 mr-2" />
                  Watch Video & Earn Freeze
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});

StreakFreezeCard.displayName = 'StreakFreezeCard';
