import { ArrowLeft, Shield, Database, Eye, Bell, Cookie, Users, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const lastUpdated = "April 2026";
  const appName = "Eco App";
  const companyEmail = "support@ecoapp.co";

  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        "Account Information: Phone number, name, and optional email address when you create an account.",
        "Profile Data: Country, avatar, and preferences you choose to provide.",
        "Usage Data: Earning sessions, transaction history, referral activity, and app interactions.",
        "Device Information: Device type, operating system, and unique device identifiers for security and fraud prevention.",
        "Location Data: Country-level location for regional leaderboards and EcoPoints earning rewards and redemption services."
      ]
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        "To provide and maintain the Eco App services including earning, wallet, and rewards features.",
        "To process transactions and maintain your EcoPoints balance.",
        "To display leaderboards and community features.",
        "To send important updates about your account and earning sessions.",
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
        "Watching rewarded ads is voluntary and provides EcoPoints bonuses and earning boosts.",
        "Ad revenue helps fund EcoPoints earning rewards and redemption services and maintain free app access."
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
        "Public leaderboard data (username, country, earning stats) is visible to other users.",
        "We may share anonymized, aggregated data for research and product improvement reporting.",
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
        "Portability: Export your transaction history and earning data.",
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
            use, and safeguard your information when you use our EcoPoints earning rewards and redemption services. 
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

        {/* Phone State Permission */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Phone State Access</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {appName} may access your phone state information for the following purposes:
          </p>
          <ul className="mt-3 space-y-2">
            <li className="flex gap-3 text-sm text-muted-foreground">
              <span className="text-primary mt-1">•</span>
              <span>To generate unique device identifiers for fraud prevention and account security.</span>
            </li>
            <li className="flex gap-3 text-sm text-muted-foreground">
              <span className="text-primary mt-1">•</span>
              <span>To ensure only one active earning session per device.</span>
            </li>
            <li className="flex gap-3 text-sm text-muted-foreground">
              <span className="text-primary mt-1">•</span>
              <span>To detect and prevent abuse of the rewards system.</span>
            </li>
          </ul>
        </div>

        {/* Children's Privacy */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Children's Privacy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {appName} is not intended for children under 13 years of age (or 16 in the European Economic Area). 
            We do not knowingly collect personal information from children. If you are a parent or guardian 
            and believe your child has provided us with personal information, please contact us immediately 
            and we will delete such information.
          </p>
        </div>

        {/* International Data Transfers */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">International Data Transfers</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your information may be transferred to and processed in countries other than your own. 
            We ensure appropriate safeguards are in place to protect your data in accordance with 
            applicable data protection laws, including standard contractual clauses where required.
          </p>
        </div>

        {/* Data Retention */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Data Retention</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We retain your personal data for as long as your account is active or as needed to provide 
            services. We may retain certain information for legitimate business purposes, legal compliance, 
            dispute resolution, and enforcement of agreements. You can request deletion of your account 
            and data at any time.
          </p>
        </div>

        {/* Changes to Policy */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Changes to This Policy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We may update this privacy policy from time to time. We will notify you of any material changes 
            by posting the new policy on this page, updating the "Last updated" date, and where appropriate, 
            sending you a notification. You are advised to review this policy periodically.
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
            <p><span className="text-muted-foreground">Email:</span> <a href={`mailto:${companyEmail}`} className="text-primary hover:underline">{companyEmail}</a></p>
            <p><span className="text-muted-foreground">Website:</span> <a href="https://app.ecoapp.co" className="text-primary hover:underline">app.ecoapp.co</a></p>
            <p className="text-muted-foreground mt-2">Response time: Within 30 days of receiving your request.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
