import { GreenActionsCard } from "@/components/GreenActionsCard";
import { GreenJourneyCard } from "@/components/GreenJourneyCard";

const Impact = () => (
  <div className="flex flex-col h-full">
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background safe-top pb-[var(--page-bottom-space)]">
      <div className="max-w-md mx-auto px-4 pt-4 space-y-4">
        <h1 className="text-xl font-bold text-foreground">Impact</h1>
        <GreenActionsCard />
        <GreenJourneyCard />
      </div>
    </div>
  </div>
);

export default Impact;
