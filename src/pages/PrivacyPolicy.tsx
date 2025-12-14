import { ArrowLeft, Shield, Database, Eye, Bell, Cookie, Users, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const lastUpdated = "December 14, 2024";

  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        "Account Information: Phone number, name, and optional email address when you create an account.",
        "Profile Data: Country, avatar, and preferences you choose to provide.",
        "Usage Data: Mining sessions, transaction history, referral activity, and app interactions.",
        "Device Information: Device type, operating system, and unique device identifiers for security and fraud prevention.",
        "Location Data: Country-level location for regional leaderboards (precise location only when you opt-in for climate gigs)."
      ]
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        "To provide and maintain the Eco App services including mining, wallet, and rewards features.",
        "To process transactions and maintain your Ecoin balance.",
        "To display leaderboards and community features.",
        "To send important updates about your account and mining sessions.",
        "To improve our services and develop new features.",
        "To prevent fraud and ensure platform security."
      ]
    },
    {
      icon: Bell,
      title: "Advertising",
      content: [
        "We use Google AdMob to display advertisements within the app.",
        "AdMob may collect device identifiers and usage data to serve personalized ads.",
        "You can opt-out of personalized advertising in your device settings.",
        "Watching rewarded ads is voluntary and provides Ecoin bonuses and mining boosts.",
        "Ad revenue helps fund climate action projects and maintain free app access."
      ]
    },
    {
      icon: Cookie,
      title: "Data Storage & Security",
      content: [
        "Your data is stored securely using Supabase with bank-level encryption.",
        "Passwords are hashed and never stored in plain text.",
        "We implement Row Level Security (RLS) to ensure you can only access your own data.",
        "Regular security audits are conducted to protect your information.",
        "Data is retained as long as your account is active or as required by law."
      ]
    },
    {
      icon: Users,
      title: "Data Sharing",
      content: [
        "We do not sell your personal information to third parties.",
        "Public leaderboard data (username, country, mining stats) is visible to other users.",
        "We may share anonymized, aggregated data for research and climate impact reporting.",
        "Service providers (hosting, analytics) may process data on our behalf under strict agreements.",
        "We may disclose information if required by law or to protect our rights and safety."
      ]
    },
    {
      icon: Shield,
      title: "Your Rights",
      content: [
        "Access: Request a copy of your personal data at any time.",
        "Correction: Update or correct inaccurate information in your profile.",
        "Deletion: Request deletion of your account and associated data.",
        "Portability: Export your transaction history and mining data.",
        "Opt-out: Disable personalized ads and optional notifications.",
        "For GDPR users: You have additional rights under European data protection law."
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 p-4 max-w-4xl mx-auto">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate(-1)}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold">Privacy Policy</h1>
            <p className="text-xs text-muted-foreground">Last updated: {lastUpdated}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-4 pb-24 space-y-6">
        {/* Introduction */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Your Privacy Matters</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Eco App is committed to protecting your privacy. This policy explains how we collect, 
            use, and safeguard your information when you use our climate action and rewards platform. 
            By using Eco App, you agree to the practices described in this policy.
          </p>
        </div>

        {/* Sections */}
        {sections.map((section, index) => (
          <div key={index} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <section.icon className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-lg font-semibold">{section.title}</h2>
            </div>
            <ul className="space-y-3">
              {section.content.map((item, itemIndex) => (
                <li key={itemIndex} className="flex gap-3 text-sm text-muted-foreground">
                  <span className="text-primary mt-1">•</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Children's Privacy */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Children's Privacy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Eco App is not intended for children under 13 years of age. We do not knowingly collect 
            personal information from children under 13. If you are a parent or guardian and believe 
            your child has provided us with personal information, please contact us immediately.
          </p>
        </div>

        {/* Changes to Policy */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Changes to This Policy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We may update this privacy policy from time to time. We will notify you of any changes 
            by posting the new policy on this page and updating the "Last updated" date. You are 
            advised to review this policy periodically for any changes.
          </p>
        </div>

        {/* Contact */}
        <div className="bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Contact Us</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            If you have any questions about this Privacy Policy or our data practices, please contact us:
          </p>
          <div className="space-y-1 text-sm">
            <p><span className="text-muted-foreground">Email:</span> <a href="mailto:guyamiskel@gmail.com" className="text-primary hover:underline">guyamiskel@gmail.com</a></p>
            <p><span className="text-muted-foreground">Website:</span> <a href="https://ecoapp.com" className="text-primary hover:underline">ecoapp.com</a></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
