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
        // Dark card styling with 16px padding and 20px radius
        // No faded overlay text - clean dark background
        "onboarding-card p-5 animate-slide-in-question",
        className
      )}
    >
      {children}
    </div>
  );
};

export default QuizCard;
