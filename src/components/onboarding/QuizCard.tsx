import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface QuizCardProps {
  children: ReactNode;
  className?: string;
  animationKey?: string | number;
}

const QuizCard = ({ children, className, animationKey }: QuizCardProps) => {
  return (
    <div
      key={animationKey}
      className={cn(
        "onboarding-card p-4 sm:p-5 animate-slide-in-question",
        className
      )}
    >
      {children}
    </div>
  );
};

export default QuizCard;
