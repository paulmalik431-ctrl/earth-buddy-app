import { memo } from 'react';
import { Zap, Users, Award, Flame, CheckCircle, Info } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface RateBreakdownSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  baseRate: number;
  trustCircleBoost: number;
  referralBoost: number;
  actionBoost: number;
  streakBoost: number;
  totalRate: number;
}

interface BreakdownItemProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  value: string;
  isActive?: boolean;
}

const BreakdownItem = memo(({ icon, label, description, value, isActive = true }: BreakdownItemProps) => (
  <div 
    className={cn(
      'flex items-center gap-3 p-3 rounded-lg',
      'bg-card/50 border border-border/50',
      !isActive && 'opacity-50'
    )}
  >
    <div className={cn(
      'w-10 h-10 rounded-full flex items-center justify-center',
      isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
    )}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="font-medium text-sm text-foreground">{label}</div>
      <div className="text-xs text-muted-foreground truncate">{description}</div>
    </div>
    <div className={cn(
      'font-mono text-sm font-semibold',
      isActive ? 'text-primary' : 'text-muted-foreground'
    )}>
      {value}
    </div>
  </div>
));

BreakdownItem.displayName = 'BreakdownItem';

export const RateBreakdownSheet = memo(({
  open,
  onOpenChange,
  baseRate,
  trustCircleBoost,
  referralBoost,
  actionBoost,
  streakBoost,
  totalRate,
}: RateBreakdownSheetProps) => {
  const formatMultiplier = (value: number) => {
    if (value === 0) return '—';
    if (value >= 1) return `+${((value - 1) * 100).toFixed(0)}%`;
    return `${(value * 100).toFixed(0)}%`;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh]">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-primary" />
            How Your Rate is Calculated
          </SheetTitle>
          <SheetDescription>
            Your earning rate is based on your activity and community engagement.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-2 pb-6">
          <BreakdownItem
            icon={<Zap className="w-5 h-5" />}
            label="Base Rate"
            description="Standard earning rate for all users"
            value={`${baseRate.toFixed(4)}/hr`}
            isActive={true}
          />
          
          <BreakdownItem
            icon={<Users className="w-5 h-5" />}
            label="Trust Circle"
            description="Bonus from verified connections"
            value={formatMultiplier(trustCircleBoost)}
            isActive={trustCircleBoost > 0}
          />
          
          <BreakdownItem
            icon={<CheckCircle className="w-5 h-5" />}
            label="Referral Bonus"
            description="Bonus from active referrals"
            value={formatMultiplier(referralBoost)}
            isActive={referralBoost > 0}
          />
          
          <BreakdownItem
            icon={<Award className="w-5 h-5" />}
            label="Action Bonus"
            description="Bonus from completing gigs & actions"
            value={formatMultiplier(actionBoost)}
            isActive={actionBoost > 0}
          />
          
          <BreakdownItem
            icon={<Flame className="w-5 h-5" />}
            label="Streak Bonus"
            description="Bonus from daily check-in streak"
            value={formatMultiplier(streakBoost)}
            isActive={streakBoost > 0}
          />
        </div>

        {/* Total */}
        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Total Rate</div>
              <div className="text-xs text-muted-foreground">Your current earning speed</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-bold text-primary">
                {totalRate.toFixed(4)}
              </div>
              <div className="text-xs text-muted-foreground">ECO per hour</div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
});

RateBreakdownSheet.displayName = 'RateBreakdownSheet';
