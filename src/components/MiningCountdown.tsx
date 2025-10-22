import { Clock } from "lucide-react";

interface MiningCountdownProps {
  isMining: boolean;
  timeRemaining: number;
  formatTimeRemaining: () => string;
}

export const MiningCountdown = ({ 
  isMining, 
  timeRemaining, 
  formatTimeRemaining 
}: MiningCountdownProps) => {
  if (!isMining) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 border border-muted/50">
        <Clock className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium text-muted-foreground/70">
          Ready to Mine
        </span>
      </div>
    );
  }

  // Check if in last 5 minutes
  const isLastFiveMinutes = timeRemaining < 5 * 60 * 1000;

  return (
    <div 
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-300 ${
        isLastFiveMinutes 
          ? 'bg-destructive/10 border-destructive/50 animate-pulse' 
          : 'bg-primary/10 border-primary/50'
      }`}
      title="Mining ends when countdown reaches zero"
    >
      <Clock className={`w-4 h-4 ${isLastFiveMinutes ? 'text-destructive' : 'text-primary'}`} />
      <span 
        className={`text-sm font-mono font-bold ${
          isLastFiveMinutes ? 'text-destructive' : 'text-primary'
        }`}
        style={{
          textShadow: isLastFiveMinutes 
            ? '0 0 8px rgba(239, 68, 68, 0.3)' 
            : '0 0 8px rgba(0, 255, 156, 0.3)'
        }}
      >
        ⏱ {formatTimeRemaining()}
      </span>
    </div>
  );
};
