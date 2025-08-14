import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Star, Zap, Crown, ChevronDown, ChevronUp, Users, Calendar, Shield, Target } from "lucide-react";
import { toast } from "sonner";

const SubscriptionPlans = () => {
  const [expandedPlan, setExpandedPlan] = useState<number | null>(null);

  const plans = [
    {
      name: "Starter",
      price: 9,
      period: "month",
      description: "Perfect for individuals starting their climate journey",
      fullDescription: "Begin your carbon neutrality journey with our entry-level plan designed for environmentally conscious individuals. Track your personal carbon footprint, offset essential emissions, and learn about sustainable living through our comprehensive educational resources.",
      icon: Zap,
      popular: false,
      features: [
        "Offset 2 tons CO2 monthly",
        "Basic carbon footprint tracking",
        "Access to 50+ climate projects",
        "Monthly impact reports",
        "Community access"
      ],
      detailedFeatures: {
        carbonOffset: "2 tons CO2/month",
        projectAccess: "50+ verified projects",
        reporting: "Monthly impact summaries",
        support: "Community forum access",
        guarantee: "30-day money-back guarantee"
      },
      whatYouGet: [
        "Personal carbon dashboard",
        "Monthly offset certificates",
        "Educational climate content",
        "Community challenges",
        "Basic emission tracking"
      ],
      bestFor: "Individuals starting their sustainability journey",
      commitment: "Month-to-month, cancel anytime",
      buttonText: "Get Started",
      buttonVariant: "outline" as const
    },
    {
      name: "Climate Hero",
      price: 19,
      period: "month",
      description: "Most popular plan for committed eco-warriors",
      fullDescription: "Our most comprehensive plan for dedicated environmental advocates. Get advanced analytics, personalized coaching, and priority access to the most impactful climate projects. Perfect for those serious about making a significant difference.",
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
      detailedFeatures: {
        carbonOffset: "5 tons CO2/month",
        projectAccess: "Priority selection from 100+ projects",
        reporting: "Weekly detailed analytics",
        support: "Personal carbon coach",
        guarantee: "60-day money-back guarantee"
      },
      whatYouGet: [
        "Advanced impact analytics",
        "Personal carbon reduction coach",
        "Weekly progress reports",
        "Exclusive project access",
        "Achievement system",
        "Premium educational content"
      ],
      bestFor: "Committed individuals and small families",
      commitment: "Recommended 6-month commitment",
      buttonText: "Start Hero Journey",
      buttonVariant: "hero" as const
    },
    {
      name: "Planet Protector",
      price: 39,
      period: "month",
      description: "Maximum impact for sustainability leaders",
      fullDescription: "The ultimate climate action plan for those who want to lead by example. Includes premium project portfolios, family coverage, corporate partnership opportunities, and direct communication with project teams for maximum transparency and impact.",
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
      detailedFeatures: {
        carbonOffset: "10 tons CO2/month",
        projectAccess: "Exclusive premium project portfolio",
        reporting: "Real-time impact tracking",
        support: "Dedicated impact consultant",
        guarantee: "90-day money-back guarantee"
      },
      whatYouGet: [
        "Dedicated impact consultant",
        "Real-time offset tracking",
        "Family plan coverage (4 members)",
        "Direct project team communication",
        "Corporate partnership opportunities",
        "Beta access to new features",
        "Custom impact strategies"
      ],
      bestFor: "Families, businesses, and climate leaders",
      commitment: "Annual commitment recommended",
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

        {/* Expandable Plan Buttons */}
        <div className="space-y-4 max-w-4xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={index} 
              className={`transition-all duration-300 border-border overflow-hidden ${
                plan.popular ? 'ring-2 ring-primary/20 border-primary/30' : ''
              }`}
            >
              {/* Plan Button Header */}
              <Button
                variant="ghost"
                className="w-full p-6 h-auto text-left flex items-center justify-between hover:bg-accent/50 transition-colors"
                onClick={() => setExpandedPlan(expandedPlan === index ? null : index)}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 ${
                    plan.popular 
                      ? 'bg-gradient-to-br from-primary to-primary-bright' 
                      : 'bg-accent'
                  }`}>
                    <plan.icon className={`w-8 h-8 ${plan.popular ? 'text-white' : 'text-primary'}`} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-bold text-xl text-foreground">{plan.name}</h3>
                      {plan.popular && (
                        <Badge className="bg-primary text-primary-foreground text-xs">
                          Most Popular
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground text-sm mb-2">{plan.description}</p>
                    <div className="flex items-baseline space-x-2">
                      <span className="text-2xl font-bold text-foreground">${plan.price}</span>
                      <span className="text-muted-foreground text-sm">/{plan.period}</span>
                      <span className="text-xs text-muted-foreground">
                        (${(plan.price * 12 * 0.8).toFixed(0)}/year annual)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <div className="text-sm font-medium text-primary">
                      {plan.detailedFeatures.carbonOffset}
                    </div>
                    <div className="text-xs text-muted-foreground">carbon offset</div>
                  </div>
                  {expandedPlan === index ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </Button>

              {/* Expanded Content */}
              {expandedPlan === index && (
                <CardContent className="px-6 pb-6 pt-0 animate-fade-in">
                  <div className="border-t border-border pt-6">
                    {/* Full Description */}
                    <p className="text-muted-foreground mb-6 leading-relaxed">
                      {plan.fullDescription}
                    </p>

                    {/* Key Plan Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Target className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Best For</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{plan.bestFor}</p>
                      </div>
                      
                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Commitment</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{plan.commitment}</p>
                      </div>

                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Shield className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Guarantee</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{plan.detailedFeatures.guarantee}</p>
                      </div>
                    </div>

                    {/* What You Get Section */}
                    <div className="mb-6">
                      <h4 className="font-medium text-foreground mb-3 flex items-center">
                        <Users className="w-4 h-4 mr-2 text-primary" />
                        What You Get
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {plan.whatYouGet.map((item, itemIndex) => (
                          <div key={itemIndex} className="flex items-start space-x-3">
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${
                              plan.popular ? 'bg-primary' : 'bg-accent'
                            }`}>
                              <Check className={`w-3 h-3 ${plan.popular ? 'text-white' : 'text-primary'}`} />
                            </div>
                            <span className="text-sm text-foreground leading-relaxed">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Detailed Features */}
                    <div className="bg-muted/30 rounded-lg p-4 mb-6">
                      <h4 className="font-medium text-foreground mb-3">Plan Specifications</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(plan.detailedFeatures).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-sm text-muted-foreground capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}:
                            </span>
                            <span className="text-sm font-medium text-foreground">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-3">
                      <Button
                        variant={plan.buttonVariant}
                        size="lg"
                        className="flex-1"
                        onClick={() => toast.info('Checkout coming soon!')}
                      >
                        {plan.buttonText}
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => toast.info("Free trial starting soon!")}
                      >
                        Try Free
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground text-center mt-4">
                      Cancel anytime. {plan.detailedFeatures.guarantee}
                    </p>
                  </div>
                </CardContent>
              )}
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