import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface QuizOptionProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

const QuizOption = ({ label, selected, onClick }: QuizOptionProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-4 py-3.5 flex items-center justify-between gap-3",
        "onboarding-option",
        selected && "onboarding-option-selected border-2"
      )}
    >
      <span
        className={cn(
          "text-[15px] leading-snug font-normal",
          selected ? "text-foreground font-medium" : "text-muted-foreground"
        )}
      >
        {label}
      </span>
      <div
        className={cn(
          "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
          selected
            ? "border-primary bg-primary"
            : "border-muted-foreground/40"
        )}
      >
        {selected && <Check className="w-3 h-3 text-primary-foreground" />}
      </div>
    </button>
  );
};

export default QuizOption;
