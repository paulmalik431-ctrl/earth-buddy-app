import { cn } from "@/lib/utils";

interface QuizProgressDotsProps {
  total: number;
  current: number;
}

const QuizProgressDots = ({ total, current }: QuizProgressDotsProps) => {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: total }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "h-2 rounded-full transition-all duration-200",
            index === current
              ? "w-6 bg-primary"
              : index < current
              ? "w-2 bg-primary/60"
              : "w-2 bg-muted-foreground/30"
          )}
        />
      ))}
    </div>
  );
};

export default QuizProgressDots;
