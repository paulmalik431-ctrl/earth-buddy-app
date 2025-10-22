import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

import { ArrowLeft, X, ChevronRight } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

// Minimal Klima-style quiz for onboarding
// NOTE: This is self-contained to avoid altering existing calculator component

type Option = { label: string; value: number };

type Q = {
  id: string;
  question: string;
  options: Option[];
};

// Background images matched to each question theme - optimized for mobile
const BG_BY_ID: Record<string, string> = {
  transport_miles: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=800&q=75", // City traffic
  flights: "https://images.unsplash.com/photo-1464037866556-6812c9d1c72e?auto=format&fit=crop&w=800&q=75", // Airplane in sky
  fuel: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=75", // Solar panels and wind turbines
  shopping: "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&w=800&q=75", // Modern shopping mall
};


interface OnboardingQuizProps {
  onFinish: (result: number) => void;
}

const OnboardingQuiz = ({ onFinish }: OnboardingQuizProps) => {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(4).fill(undefined as any));
  const [estimate, setEstimate] = useState(12.5); // Default estimate
  const [isCalculating, setIsCalculating] = useState(false);
  const { t } = useLanguage();

  const getQuestions = () => [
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

  // Calculate carbon footprint using the API
  const calculateFootprint = async () => {
    setIsCalculating(true);
    try {
      // Map selected indices to their corresponding option values by question id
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
          // Removed diet question from onboarding; pass 0 to keep API stable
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
      // Fallback to simple calculation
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

  // Update estimate in real-time as answers change
  useEffect(() => {
    if (answers.some(answer => answer !== undefined)) {
      calculateFootprint();
    }
  }, [answers]);

  const q = QUESTIONS[current];

  

  useEffect(() => {
    // Preload all background images
    Object.values(BG_BY_ID).forEach(url => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  return (
    <section className="relative min-h-screen">
      {/* Dynamic background per question - mobile optimized */}
        <div key={q.id} className="fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div
            className="h-full w-full bg-cover bg-center transition-opacity duration-500"
            style={{ 
              backgroundImage: `url('${BG_BY_ID[q.id] || BG_BY_ID.transport_miles}')`,
              backgroundPosition: 'center center',
              backgroundSize: 'cover'
            }}
            role="img"
            aria-label={`Background for ${q.question}`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/5 to-black/50" />
        </div>
      {/* Top HUD */}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-center pt-14">
        <div className="text-center">
          <div className="text-5xl font-extrabold tracking-tight text-white drop-shadow">{estimate.toFixed(2)}</div>
          <div className="text-white/90 text-sm">Tons CO₂e</div>
        </div>
        {current > 0 && (
          <button
            onClick={prevStep}
            className="pointer-events-auto absolute left-4 top-12 rounded-full bg-black/40 p-2 text-white hover:bg-black/60 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <button
          onClick={() => onFinish(Number(estimate.toFixed(2)))}
          className="pointer-events-auto absolute right-4 top-12 rounded-full bg-black/40 p-2 text-white"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Question card - transparent for background visibility */}
      <main className="absolute inset-x-0 bottom-28 z-10 px-4">
        <div className="mx-auto max-w-md rounded-3xl bg-background/50 backdrop-blur-lg shadow-xl border border-white/20 p-4 sm:p-6 animate-fade-in">
          <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-4 drop-shadow-md">{q.question}</h3>
          <div className="space-y-3">
            {q.options.map((opt, idx) => {
              const active = answers[current] === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setAnswer(idx)}
                  className={`group w-full text-left rounded-2xl border px-5 py-4 transition-all duration-200 ${
                    active 
                      ? "border-primary bg-gradient-to-r from-primary/30 to-primary/20 backdrop-blur-md shadow-lg shadow-primary/20 ring-2 ring-primary/40" 
                      : "border-border/40 bg-background/40 backdrop-blur-md hover:border-primary/50 hover:bg-primary/10 hover:shadow-md hover:scale-[1.02]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-medium ${active ? "text-primary" : "text-foreground"}`}>
                      {opt.label}
                    </span>
                    <div className={`w-4 h-4 rounded-full border-2 transition-all ${
                      active 
                        ? "border-primary bg-primary shadow-sm" 
                        : "border-muted-foreground/30 group-hover:border-primary/60"
                    }`}>
                      {active && (
                        <div className="w-full h-full rounded-full bg-primary-foreground scale-50" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom bar */}
      <footer className="absolute inset-x-0 bottom-0 z-10 px-6 pb-8">
        <div className="mx-auto max-w-md">
          <Button
            onClick={nextStep}
            className="w-full rounded-full h-12 text-base bg-primary-bright text-primary-bright-foreground hover:bg-primary-bright/90"
            variant="default"
          >
            Continue <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
          <div className="mt-3 text-center">
            <button
              onClick={() => onFinish(Number(estimate.toFixed(2)))}
              className="text-white/90 underline-offset-4 hover:underline"
            >
              Skip
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
};

export default OnboardingQuiz;