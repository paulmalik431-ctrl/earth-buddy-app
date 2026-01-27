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
        "onboarding-option touch-manipulation active:scale-[0.98] transition-transform",
        selected && "onboarding-option-selected"
      )}
    >
      {/* Option text - white with strong readability */}
      <span
        className={cn(
          "text-[15px] leading-snug",
          selected 
            ? "text-white font-semibold" 
            : "text-white/90 font-medium"
        )}
      >
        {label}
      </span>
      {/* Radio button - bright green when selected */}
      <div
        className={cn(
          "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
          selected
            ? "border-primary bg-primary"
            : "border-white/40 bg-transparent"
        )}
      >
        {selected && <Check className="w-3 h-3 text-black" strokeWidth={3} />}
      </div>
    </button>
  );
};

export default QuizOption;
