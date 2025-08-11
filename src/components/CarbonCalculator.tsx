import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, Plane, Car, Home, Utensils } from "lucide-react";

const CarbonCalculator = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);

  const questions = [
    {
      id: "transport",
      icon: Car,
      title: "Transportation",
      question: "How many miles do you drive per week?",
      options: [
        { label: "0-50 miles", value: 1 },
        { label: "50-150 miles", value: 2 },
        { label: "150-300 miles", value: 3 },
        { label: "300+ miles", value: 4 }
      ]
    },
    {
      id: "flights",
      icon: Plane,
      title: "Air Travel",
      question: "How many flights do you take per year?",
      options: [
        { label: "0-1 flights", value: 1 },
        { label: "2-4 flights", value: 2 },
        { label: "5-10 flights", value: 3 },
        { label: "10+ flights", value: 4 }
      ]
    },
    {
      id: "energy",
      icon: Home,
      title: "Home Energy",
      question: "What type of energy does your home use?",
      options: [
        { label: "100% renewable energy", value: 1 },
        { label: "Mostly renewable", value: 2 },
        { label: "Mixed energy sources", value: 3 },
        { label: "Mostly fossil fuels", value: 4 }
      ]
    },
    {
      id: "diet",
      icon: Utensils,
      title: "Diet",
      question: "How would you describe your diet?",
      options: [
        { label: "Vegan", value: 1 },
        { label: "Vegetarian", value: 2 },
        { label: "Occasionally meat", value: 3 },
        { label: "Regular meat consumption", value: 4 }
      ]
    }
  ];

  const handleAnswer = (value: number) => {
    const newAnswers = [...answers];
    newAnswers[currentStep] = value;
    setAnswers(newAnswers);

    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Calculate result (simple formula for demo)
      const total = newAnswers.reduce((sum, answer) => sum + answer, 0);
      const carbonFootprint = total * 2.5; // Simplified calculation
      setResult(carbonFootprint);
    }
  };

  const resetCalculator = () => {
    setCurrentStep(0);
    setAnswers([]);
    setResult(null);
  };

  const progress = ((currentStep + 1) / questions.length) * 100;

  if (result !== null) {
    return (
      <section id="calculator" className="py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="max-w-2xl mx-auto border-primary/20">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl font-bold text-foreground mb-4">
                Your Carbon Footprint
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <div className="w-32 h-32 bg-gradient-to-br from-primary to-primary-bright rounded-full flex items-center justify-center mx-auto">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white">{result.toFixed(1)}</div>
                  <div className="text-sm text-white/90">tons CO2/year</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-lg text-muted-foreground">
                  Your estimated annual carbon footprint is <strong>{result.toFixed(1)} tons of CO2</strong>.
                </p>
                <p className="text-sm text-muted-foreground">
                  The global average is 4.8 tons per person. Let's work together to reduce and offset your impact!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                <Button variant="hero" onClick={resetCalculator}>
                  Recalculate
                </Button>
                <Button variant="eco" onClick={() => document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })}>
                  Start Offsetting
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  const currentQuestion = questions[currentStep];

  return (
    <section id="calculator" className="py-20 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Calculate Your Carbon Footprint
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Take our quick 4-question quiz to estimate your annual carbon emissions
          </p>
        </div>

        <Card className="max-w-2xl mx-auto border-primary/20">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <Badge variant="outline" className="border-primary text-primary">
                Question {currentStep + 1} of {questions.length}
              </Badge>
              <div className="flex items-center space-x-2">
                <currentQuestion.icon className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-primary">{currentQuestion.title}</span>
              </div>
            </div>
            <Progress value={progress} className="h-2" />
          </CardHeader>
          
          <CardContent className="space-y-6">
            <h3 className="text-2xl font-semibold text-foreground text-center">
              {currentQuestion.question}
            </h3>
            
            <div className="grid grid-cols-1 gap-3">
              {currentQuestion.options.map((option, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="p-4 h-auto text-left justify-start hover:border-primary hover:bg-primary/5"
                  onClick={() => handleAnswer(option.value)}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">{index + 1}</span>
                    </div>
                    <span className="text-foreground">{option.label}</span>
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default CarbonCalculator;