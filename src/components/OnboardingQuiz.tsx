import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, X, ChevronRight, Leaf } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import QuizProgressDots from "@/components/onboarding/QuizProgressDots";
import QuizOption from "@/components/onboarding/QuizOption";
import QuizCard from "@/components/onboarding/QuizCard";

type Option = { label: string; value: number };

type Question = {
  id: string;
  question: string;
  options: Option[];
};

interface OnboardingQuizProps {
  onFinish: (result: number) => void;
}

const OnboardingQuiz = ({ onFinish }: OnboardingQuizProps) => {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(4).fill(undefined));
  const [estimate, setEstimate] = useState(12.5);
  const [isCalculating, setIsCalculating] = useState(false);
  const { t } = useLanguage();

  const getQuestions = (): Question[] => [
    {
      id: "transport_miles",
      question: t('quiz.question1'),
      options: [
        { label: t('quiz.question1.walk'), value: 0 },
        { label: t('quiz.question1.public'), value: 1 },
        { label: t('quiz.question1.car'), value: 2 },
        { label: t('quiz.question1.carpool'), value: 3 },
        { label: t('quiz.question1.remote'), value: 0 },
      ],
    },
    {
      id: "flights",
      question: t('quiz.question4'),
      options: [
        { label: t('quiz.question4.never'), value: 0 },
        { label: t('quiz.question4.rarely'), value: 1 },
        { label: t('quiz.question4.sometimes'), value: 2 },
        { label: t('quiz.question4.often'), value: 3 },
      ],
    },
    {
      id: "fuel",
      question: t('quiz.question3'),
      options: [
        { label: t('quiz.question3.renewable'), value: 0 },
        { label: t('quiz.question3.efficient'), value: 0.5 },
        { label: t('quiz.question3.standard'), value: 1 },
        { label: t('quiz.question3.high'), value: 2 },
      ],
    },
    {
      id: "shopping",
      question: t('quiz.question5'),
      options: [
        { label: t('quiz.question5.local'), value: 0 },
        { label: t('quiz.question5.conscious'), value: 1 },
        { label: t('quiz.question5.standard'), value: 2 },
        { label: t('quiz.question5.frequent'), value: 3 },
      ],
    },
  ];

  const QUESTIONS = getQuestions();

  const setAnswer = (selectedIndex: number) => {
    if (answers[current] === selectedIndex) return;
    const next = [...answers];
    next[current] = selectedIndex;
    setAnswers(next);
  };

  const calculateFootprint = async () => {
    setIsCalculating(true);
    try {
      const valuesById: Record<string, number> = {};
      QUESTIONS.forEach((question, i) => {
        const idx = answers[i];
        const val = Number.isFinite(idx) ? question.options[idx!]?.value ?? 0 : 0;
        valuesById[question.id] = val;
      });

      const { data, error } = await supabase.functions.invoke('calculate-carbon-footprint', {
        body: {
          transport_miles: valuesById.transport_miles || 0,
          flights: valuesById.flights || 0,
          fuel: valuesById.fuel || 0,
          shopping: valuesById.shopping || 0,
          diet: 0,
          household: 0,
          renewables: 0,
        }
      });

      if (error) throw error;
      
      setEstimate(data.carbonFootprint);
      return data.carbonFootprint;
    } catch (error) {
      console.error('Error calculating carbon footprint:', error);
      const baseline = 19.5;
      const score = answers.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
      const fallbackEstimate = Math.max(4.8, baseline - score * 0.8);
      setEstimate(fallbackEstimate);
      return fallbackEstimate;
    } finally {
      setIsCalculating(false);
    }
  };

  const nextStep = async () => {
    if (current < QUESTIONS.length - 1) {
      setCurrent((c) => c + 1);
    } else {
      const finalEstimate = await calculateFootprint();
      onFinish(Number(finalEstimate.toFixed(2)));
    }
  };

  const prevStep = () => setCurrent((c) => Math.max(0, c - 1));

  useEffect(() => {
    if (answers.some(answer => answer !== undefined)) {
      calculateFootprint();
    }
  }, [answers]);

  const q = QUESTIONS[current];
  const hasAnswer = answers[current] !== undefined;

  return (
    <section className="fixed inset-0 z-50 onboarding-bg flex flex-col">
      {/* Header with progress - safe area for iOS notch */}
      <header className="flex-shrink-0 px-4 pt-4 pb-4 safe-top">
        <div className="flex items-center justify-between mb-6">
          {current > 0 ? (
            <button
              onClick={prevStep}
              className="p-2 -ml-2 rounded-full text-white/80 hover:bg-white/10 transition-colors touch-manipulation"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-9" />
          )}
          
          {/* Estimate display - visible on black background */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20">
            <Leaf className="w-4 h-4 text-primary" />
            <span className="text-lg font-bold text-white">{estimate.toFixed(1)}</span>
            <span className="text-xs text-white/60">t CO₂</span>
          </div>
          
          <button
            onClick={() => onFinish(Number(estimate.toFixed(2)))}
            className="p-2 -mr-2 rounded-full text-white/80 hover:bg-white/10 transition-colors touch-manipulation"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Progress indicator - question number visible */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-white/80 text-sm font-medium">
            Question {current + 1} of {QUESTIONS.length}
          </span>
        </div>
        
        {/* Progress dots */}
        <QuizProgressDots total={QUESTIONS.length} current={current} />
      </header>

      {/* Main content - centered */}
      <main className="flex-1 flex items-center justify-center px-4 pb-4 overflow-y-auto">
        <div className="w-full max-w-md">
          <QuizCard animationKey={current}>
            {/* Question - white and bold for high contrast */}
            <h2 className="text-lg font-bold text-white mb-6 leading-snug">
              {q.question}
            </h2>
            
            {/* Options - 12px spacing */}
            <div className="space-y-3">
              {q.options.map((opt, idx) => (
                <QuizOption
                  key={idx}
                  label={opt.label}
                  selected={answers[current] === idx}
                  onClick={() => setAnswer(idx)}
                />
              ))}
            </div>
          </QuizCard>
        </div>
      </main>

      {/* Footer with Continue button - safe area for iOS home indicator */}
      <footer className="flex-shrink-0 px-4 pb-4 pt-4 safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
        <div className="max-w-md mx-auto space-y-3">
          <Button
            onClick={nextStep}
            disabled={!hasAnswer || isCalculating}
            className="w-full h-14 rounded-full text-base font-bold onboarding-continue-btn disabled:bg-[hsl(0_0%_25%)] disabled:text-[hsl(0_0%_50%)] touch-manipulation active:scale-[0.98] transition-transform"
          >
            {isCalculating ? (
              "Calculating..."
            ) : current === QUESTIONS.length - 1 ? (
              "See Results"
            ) : (
              <>
                Continue <ChevronRight className="ml-1 h-5 w-5" />
              </>
            )}
          </Button>
          
          <button
            onClick={() => onFinish(Number(estimate.toFixed(2)))}
            className="w-full py-2 text-sm text-white/50 hover:text-white/80 transition-colors touch-manipulation"
          >
            Skip quiz
          </button>
        </div>
      </footer>
    </section>
  );
};

export default OnboardingQuiz;
