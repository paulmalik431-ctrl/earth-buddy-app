import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FullscreenVideo from "@/components/FullscreenVideo";
import OnboardingQuiz from "@/components/OnboardingQuiz";
import { Button } from "@/components/ui/button";

const Onboarding = () => {
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Eco App – Calculate your footprint";
  }, []);

  const handleFinish = (r: number) => setResult(r);

  return (
    <div className="relative min-h-screen">
      {(!started || result !== null) && (
        <FullscreenVideo src="/videos/forest-loop.mp4" />
      )}

      {!started && result === null && (
        <section className="relative z-10 flex min-h-screen flex-col items-center justify-center text-center">
          <div className="animate-fade-in">
            <img
              src="/lovable-uploads/e8ba48ef-ed13-474e-a1dd-1c20e60b6f25-transparent.png"
              alt="Eco App logo"
              className="mx-auto h-16 w-16 rounded-lg shadow-lg"
              width={64}
              height={64}
            />
            <h1 className="mt-4 text-4xl font-bold text-white">Eco App</h1>
          </div>
          <div className="absolute bottom-16 w-full px-6">
            <Button
              onClick={() => setStarted(true)}
              className="mx-auto block w-full max-w-md rounded-full h-12 text-base bg-primary-bright text-primary-bright-foreground hover:bg-primary-bright/90"
            >
              Calculate your footprint
            </Button>
            <p className="mt-4 text-white/80">Already a member? <button onClick={() => navigate("/auth")} className="underline">Log in</button></p>
          </div>
        </section>
      )}

      {started && result === null && (
        <OnboardingQuiz onFinish={handleFinish} />
      )}

      {result !== null && (
        <section className="relative z-10 min-h-screen px-4 flex items-end pb-24">
          <div className="mx-auto w-full max-w-md">
            <div className="rounded-3xl bg-background/90 backdrop-blur-md border border-white/10 p-6 text-center shadow-2xl animate-fade-in">
              <h2 className="text-white/90 text-lg mb-2">Meet your personal carbon footprint:</h2>
              <div className="mx-auto mt-2 rounded-2xl bg-background p-6 shadow">
                <div className="text-5xl font-extrabold text-foreground">{result.toFixed(2)}</div>
                <div className="text-muted-foreground">Tons CO₂e</div>
              </div>
              <div className="mt-6 space-y-3">
                <Button onClick={() => navigate("/auth", { state: { result } })} className="w-full rounded-full h-12 text-base">
                  Create your account
                </Button>
                <Button onClick={() => navigate("/home")} variant="secondary" className="w-full rounded-full h-12 text-base">
                  Explore without account
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Onboarding;
