import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, X, ChevronRight } from "lucide-react";
import FullscreenVideo from "@/components/FullscreenVideo";
import { supabase } from "@/integrations/supabase/client";

// Minimal Klima-style quiz for onboarding
// NOTE: This is self-contained to avoid altering existing calculator component

type Option = { label: string; value: number };

type Q = {
  id: string;
  question: string;
  options: Option[];
};

const QUESTIONS: Q[] = [
  {
    id: "transport_miles",
    question: "How much do you get around by car annually?",
    options: [
      { label: "I don't drive", value: 0 },
      { label: "Up to 10,000 km", value: 1 },
      { label: "10,000 - 50,000 km", value: 2 },
      { label: "50,000 km and beyond", value: 3 },
    ],
  },
  {
    id: "flights",
    question: "How would you describe your flying habits in a typical year?",
    options: [
      { label: "Rarely or never", value: 0 },
      { label: "Occasionally", value: 1 },
      { label: "Regularly", value: 2 },
    ],
  },
  {
    id: "fuel",
    question: "What kind of fuel does your car use?",
    options: [
      { label: "Electric (green energy)", value: 0 },
      { label: "Electric", value: 0.5 },
      { label: "Natural gas", value: 1 },
      { label: "Gasoline / Diesel / Hybrid", value: 2 },
    ],
  },
  {
    id: "diet",
    question: "Which best describes your diet?",
    options: [
      { label: "Vegan", value: 0 },
      { label: "Vegetarian", value: 1 },
      { label: "Occasionally meat", value: 2 },
      { label: "Regularly meat", value: 3 },
    ],
  },
  {
    id: "shopping",
    question: "How much do you shop?",
    options: [
      { label: "Rarely", value: 0 },
      { label: "Average", value: 1 },
      { label: "Shopper", value: 2 },
      { label: "Luxury shopper", value: 3 },
    ],
  },
  {
    id: "household",
    question: "How many people live in your home?",
    options: [
      { label: "Just me", value: 3 },
      { label: "Two people", value: 2 },
      { label: "Three people", value: 2 },
      { label: "Four to six people", value: 1 },
      { label: "Seven or more people", value: 1 },
    ],
  },
  {
    id: "renewables",
    question: "Do you have renewable electricity at home?",
    options: [
      { label: "Yes", value: 0 },
      { label: "Not yet", value: 2 },
      { label: "Not sure", value: 1 },
    ],
  },
];

const BG_BY_ID: Record<string, { src: string; alt: string }> = {
  transport_miles: {
    src: "https://images.unsplash.com/photo-1501706362039-c06b2d715385?auto=format&fit=crop&w=1920&q=80",
    alt: "Aerial view of a highway with several cars",
  },
  flights: {
    src: "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=1920&q=80",
    alt: "Airplane wing flying above the clouds",
  },
  fuel: {
    src: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=1920&q=80",
    alt: "Gas station at night with fuel pumps",
  },
  diet: {
    src: "https://images.unsplash.com/photo-1516685018646-549198525c1b?auto=format&fit=crop&w=1920&q=80",
    alt: "Chef cooking in a professional kitchen",
  },
  shopping: {
    src: "https://images.unsplash.com/photo-1508921912186-1d1a45ebb3c1?auto=format&fit=crop&w=1920&q=80",
    alt: "Modern shopping mall interior with people",
  },
  household: {
    src: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1920&q=80",
    alt: "Cozy home interior living room",
  },
  renewables: {
    src: "https://images.unsplash.com/photo-1509395176047-4a66953fd231?auto=format&fit=crop&w=1920&q=80",
    alt: "Solar panels installed on a rooftop",
  },
};

const VIDEO_BY_ID: Record<string, string> = {
  transport_miles: "/videos/daytime-traffic-56.mp4",
  flights: "/videos/plane-wing-4368.mp4",
  fuel: "/videos/gas-station-51797.mp4",
  shopping: "/videos/mall-interior.mp4",
  renewables: "/videos/solar-rooftop-23276.mp4",
  // diet, household will gracefully fall back to image + kenburns
};

interface OnboardingQuizProps {
  onFinish: (result: number) => void;
}

const OnboardingQuiz = ({ onFinish }: OnboardingQuizProps) => {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(QUESTIONS.length).fill(undefined as any));
  const [estimate, setEstimate] = useState(12.5); // Default estimate
  const [isCalculating, setIsCalculating] = useState(false);

  const setAnswer = (value: number) => {
    const next = [...answers];
    next[current] = value;
    setAnswers(next);
  };

  // Calculate carbon footprint using the API
  const calculateFootprint = async () => {
    setIsCalculating(true);
    try {
      const { data, error } = await supabase.functions.invoke('calculate-carbon-footprint', {
        body: {
          transport_miles: answers[0] || 0,
          flights: answers[1] || 0,
          fuel: answers[2] || 0,
          diet: answers[3] || 0,
          shopping: answers[4] || 0,
          household: answers[5] || 0,
          renewables: answers[6] || 0,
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

  const videoSrc = VIDEO_BY_ID[q.id];

  useEffect(() => {
    // Preload available videos for smoother transitions
    const urls = Object.values(VIDEO_BY_ID);
    const videos = urls.map((u) => {
      const v = document.createElement("video");
      v.src = u;
      v.preload = "auto";
      v.muted = true;
      v.playsInline = true as any;
      return v;
    });
    return () => {
      videos.forEach((v) => {
        v.src = "";
        v.load?.();
      });
    };
  }, []);

  return (
    <section className="relative min-h-screen">
      {/* Dynamic background per question */}
      {videoSrc ? (
        <FullscreenVideo key={q.id} src={videoSrc} poster={q.id === 'transport_miles' ? undefined : BG_BY_ID[q.id]?.src} />
      ) : (
        <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div
            key={q.id}
            className="h-full w-full bg-cover bg-center animate-kenburns animate-fade-in will-change-transform"
            style={{ backgroundImage: `url('${(BG_BY_ID[q.id]?.src) || "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80"}')` }}
            aria-label={(BG_BY_ID[q.id]?.alt) || "Background"}
            role="img"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/60" />
        </div>
      )}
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

      {/* Question card */}
      <main className="absolute inset-x-0 bottom-28 z-10 px-4">
        <div className="mx-auto max-w-md rounded-3xl bg-background/90 backdrop-blur-md shadow-xl border border-white/10 p-4 sm:p-6 animate-fade-in">
          <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-4">{q.question}</h3>
          <div className="space-y-3">
            {q.options.map((opt, idx) => {
              const active = answers[current] === opt.value;
              console.log(`Option ${opt.label}: value=${opt.value}, current answer=${answers[current]}, active=${active}`);
              return (
                <button
                  key={idx}
                  onClick={() => setAnswer(opt.value)}
                  className={`group w-full text-left rounded-2xl border px-5 py-4 transition-all duration-200 ${
                    active 
                      ? "border-primary bg-gradient-to-r from-primary/20 to-primary/10 shadow-lg shadow-primary/20 ring-2 ring-primary/30" 
                      : "border-border/50 bg-background/90 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md hover:scale-[1.02]"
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