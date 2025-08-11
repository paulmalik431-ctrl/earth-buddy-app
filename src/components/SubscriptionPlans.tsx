import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Star, Zap, Crown } from "lucide-react";
import { toast } from "sonner";

const SubscriptionPlans = () => {
  const plans = [
    {
      name: "Starter",
      price: 9,
      period: "month",
      description: "Perfect for individuals starting their climate journey",
      icon: Zap,
      popular: false,
      features: [
        "Offset 2 tons CO2 monthly",
        "Basic carbon footprint tracking",
        "Access to 50+ climate projects",
        "Monthly impact reports",
        "Community access"
      ],
      buttonText: "Get Started",
      buttonVariant: "outline" as const
    },
    {
      name: "Climate Hero",
      price: 19,
      period: "month",
      description: "Most popular plan for committed eco-warriors",
      icon: Star,
      popular: true,
      features: [
        "Offset 5 tons CO2 monthly",
        "Advanced analytics dashboard",
        "Priority project selection",
        "Weekly impact reports",
        "Exclusive educational content",
        "Carbon reduction coaching",
        "Achievement badges"
      ],
      buttonText: "Start Hero Journey",
      buttonVariant: "hero" as const
    },
    {
      name: "Planet Protector",
      price: 39,
      period: "month",
      description: "Maximum impact for sustainability leaders",
      icon: Crown,
      popular: false,
      features: [
        "Offset 10 tons CO2 monthly",
        "Premium project portfolio",
        "Personal impact consultant",
        "Real-time tracking",
        "Family plan (up to 4 members)",
        "Corporate partnership opportunities",
        "Early access to new features",
        "Direct project communication"
      ],
      buttonText: "Maximize Impact",
      buttonVariant: "eco" as const
    }
  ];

  return (
    <section id="plans" className="py-20 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Choose Your Climate Impact Plan
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Start offsetting your carbon footprint today with our transparent, verified subscription plans. 
            Cancel anytime with no hidden fees.
          </p>
        </div>

        {/* Pricing Toggle */}
        <div className="flex justify-center mb-12">
          <div className="bg-muted rounded-lg p-1 flex items-center">
            <Button variant="ghost" size="sm" className="bg-background shadow-sm">
              Monthly
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              Annual
              <Badge variant="secondary" className="ml-2 bg-primary text-primary-foreground">
                Save 20%
              </Badge>
            </Button>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={index} 
              className={`relative overflow-hidden transition-all duration-300 hover:shadow-xl ${
                plan.popular 
                  ? 'border-primary shadow-lg scale-105 lg:scale-110' 
                  : 'border-border hover:border-primary/30'
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-primary to-primary-bright text-white text-center py-2 text-sm font-medium">
                  Most Popular
                </div>
              )}

              <CardHeader className={`text-center ${plan.popular ? 'pt-12' : 'pt-6'}`}>
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  plan.popular 
                    ? 'bg-gradient-to-br from-primary to-primary-bright' 
                    : 'bg-accent'
                }`}>
                  <plan.icon className={`w-8 h-8 ${plan.popular ? 'text-white' : 'text-primary'}`} />
                </div>
                
                <CardTitle className="text-2xl font-bold text-foreground mb-2">
                  {plan.name}
                </CardTitle>
                
                <p className="text-muted-foreground text-sm mb-4">
                  {plan.description}
                </p>

                <div className="space-y-1">
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-foreground">${plan.price}</span>
                    <span className="text-muted-foreground ml-2">/{plan.period}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    ${(plan.price * 12 * 0.8).toFixed(0)}/year with annual billing
                  </p>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start space-x-3">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${
                        plan.popular ? 'bg-primary' : 'bg-accent'
                      }`}>
                        <Check className={`w-3 h-3 ${plan.popular ? 'text-white' : 'text-primary'}`} />
                      </div>
                      <span className="text-sm text-foreground leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button 
                  variant={plan.buttonVariant} 
                  size="lg" 
                  className="w-full"
                  onClick={() => toast.info('Checkout coming soon')}
                >
                  {plan.buttonText}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  Cancel anytime. 30-day money-back guarantee.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16">
          <p className="text-muted-foreground mb-6">
            Need a custom plan for your organization?
          </p>
          <Button variant="outline" size="lg" onClick={() => toast.message('Contact us at sales@eco-app.com')}>
            Contact Enterprise Sales
          </Button>
        </div>
      </div>
    </section>
  );
};

export default SubscriptionPlans;