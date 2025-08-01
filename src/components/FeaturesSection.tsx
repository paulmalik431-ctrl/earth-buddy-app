import { Card, CardContent } from "@/components/ui/card";
import { Calculator, TrendingUp, Users, Leaf, BookOpen, CreditCard } from "lucide-react";

const FeaturesSection = () => {
  const features = [
    {
      icon: Calculator,
      title: "Carbon Footprint Calculator",
      description: "Get a personalized assessment of your carbon emissions with our comprehensive lifestyle quiz.",
      color: "from-primary to-primary-bright"
    },
    {
      icon: TrendingUp,
      title: "Monthly Tracking Dashboard",
      description: "Monitor your progress with detailed analytics and insights into your carbon reduction journey.",
      color: "from-primary-bright to-accent"
    },
    {
      icon: Leaf,
      title: "Verified Offset Projects",
      description: "Support high-quality reforestation, renewable energy, and conservation projects worldwide.",
      color: "from-accent to-primary"
    },
    {
      icon: CreditCard,
      title: "Flexible Subscriptions",
      description: "Choose from monthly or annual plans that automatically offset your calculated carbon footprint.",
      color: "from-primary to-primary-bright"
    },
    {
      icon: BookOpen,
      title: "Educational Content",
      description: "Learn about climate science, sustainability practices, and how your actions make a difference.",
      color: "from-primary-bright to-accent"
    },
    {
      icon: Users,
      title: "Community Impact",
      description: "Join thousands of eco-conscious individuals making a real difference for our planet.",
      color: "from-accent to-primary"
    }
  ];

  return (
    <section id="features" className="py-20 bg-gradient-to-br from-muted to-accent/20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Your holistic climate action strategy
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            We've developed an effective personal strategy for everyone who wants to take immediate and transformative climate action.
          </p>
        </div>

        {/* Core Actions - Similar to Klima's Offset, Reduce, Multiply */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          <Card className="group hover:shadow-lg transition-all duration-300 border-primary/20 hover:border-primary/40">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-bright rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Leaf className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">Offset</h3>
              <p className="text-muted-foreground leading-relaxed">
                Offset the carbon emissions you can't avoid yet, by funding high-quality and certified carbon offset projects.
              </p>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-primary/20 hover:border-primary/40">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-bright to-accent rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">Reduce</h3>
              <p className="text-muted-foreground leading-relaxed">
                Learn how to reduce your emissions by focusing on the lifestyle choices that have the highest carbon impact.
              </p>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-primary/20 hover:border-primary/40">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">Multiply</h3>
              <p className="text-muted-foreground leading-relaxed">
                Multiply your impact by getting more people involved, because nobody can solve climate change alone.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-border hover:border-primary/30">
              <CardContent className="p-6">
                <div className={`w-12 h-12 bg-gradient-to-br ${feature.color} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;