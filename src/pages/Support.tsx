import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Mail, 
  MessageCircle, 
  FileText, 
  ChevronDown,
  ExternalLink 
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/**
 * Support Page - Required for App Store Connect
 * Provides FAQs, contact info, and links to Privacy Policy
 */
const Support = () => {
  const navigate = useNavigate();

  const faqs = [
    {
      question: "What is ECOIN?",
      answer: "ECOIN is a digital reward token you earn by mining in the Earth Buddy app. Your mining activity supports verified climate action projects around the world."
    },
    {
      question: "How do I start mining?",
      answer: "Simply tap the mining ring on the Home screen to start a 24-hour mining session. Keep your streak going by mining at least once per day to maximize your earnings."
    },
    {
      question: "What happens if I miss a day?",
      answer: "If you miss a day of mining, your streak resets to 1 on your next mining session. Try to mine every day to build up your streak and earn bonus multipliers."
    },
    {
      question: "How do boosts work?",
      answer: "Watch a short video ad to activate a 1.5x boost for 30 minutes. This multiplies your mining rate while active."
    },
    {
      question: "When can I withdraw my ECOIN?",
      answer: "Withdrawal features will be available once you reach the minimum balance threshold. Check the Wallet screen for current requirements."
    },
    {
      question: "How is my data used?",
      answer: "We collect minimal data necessary for the app to function. Your data is never sold to third parties. Please review our Privacy Policy for full details."
    },
    {
      question: "Why do I see ads?",
      answer: "Ads help fund climate action projects and keep the app free. You can choose to watch optional ads to earn boosts and support more projects."
    },
    {
      question: "How do I delete my account?",
      answer: "Contact our support team via email at support@earthbuddy.app with your request. We'll process account deletion within 30 days."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="container-app py-3 flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon-sm" 
            onClick={() => navigate(-1)}
            className="touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-lg font-semibold">Support</h1>
        </div>
      </header>

      <div className="container-app py-6 space-y-6">
        {/* Contact Card */}
        <Card className="card-elevated">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-primary" />
              Contact Us
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Need help? Our support team is here for you.
            </p>
            <a 
              href="mailto:support@earthbuddy.app"
              className="flex items-center gap-3 p-3 rounded-lg bg-muted hover:bg-muted/80 transition-colors touch-manipulation"
            >
              <Mail className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm font-medium">Email Support</div>
                <div className="text-xs text-muted-foreground">support@earthbuddy.app</div>
              </div>
              <ExternalLink className="w-4 h-4 ml-auto text-muted-foreground" />
            </a>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <div>
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <ChevronDown className="w-4 h-4 text-primary" />
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="space-y-2">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`}
                className="border border-border rounded-lg bg-card px-4"
              >
                <AccordionTrigger className="text-sm text-left hover:no-underline py-3">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground pb-3">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Legal Links */}
        <Card className="card-elevated">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Legal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="ghost"
              className="w-full justify-start h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}
            >
              <FileText className="w-4 h-4 mr-3 text-muted-foreground" />
              <span>Privacy Policy</span>
              <ArrowLeft className="w-4 h-4 ml-auto rotate-180 text-muted-foreground" />
            </Button>
          </CardContent>
        </Card>

        {/* App Info */}
        <div className="text-center text-xs text-muted-foreground pt-4">
          <p>Earth Buddy v1.0</p>
          <p>© 2026 Earth Buddy. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default Support;
