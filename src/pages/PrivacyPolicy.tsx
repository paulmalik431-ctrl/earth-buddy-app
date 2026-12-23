import { ArrowLeft, Shield, Database, Eye, Bell, Cookie, Users, Mail, MapPin, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const lastUpdated = "23 December 2026";
  const appName = "Eco App";
  const companyEmail = "info@ecotechnologiesgroup.com";

  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        "Account Information: Your email address and password (stored only as a secure hash), or your phone number if you sign in by phone, and your name.",
        "Profile Data: Country, avatar, and preferences you choose to provide.",
        "Usage Data: Earning sessions, transaction history, referral activity, and app interactions.",
        "Device Information: Device type, operating system, and unique device identifiers for security and fraud prevention.",
        "Location Data: Your country, for regional leaderboards, and precise location only in the moments described under Location Data below.",
      ],
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        "To provide and maintain the Eco App services including earning, wallet, and rewards features.",
        "To process transactions and maintain your ECOIN balance.",
        "To display leaderboards and community features.",
        "To send important updates about your account and earning sessions.",
        "To improve our services and develop new features.",
        "To prevent fraud and ensure platform security.",
      ],
    },
    {
      icon: MapPin,
      title: "Location Data",
      content: [
        "We collect precise GPS location data ONLY while you actively use the Green Journey or Green Actions features. Location is used to verify that your walking route or transport journey is genuine — this determines your EcoPoints reward.",
        "When you photograph a tree you planted, we record the location at that moment, so the follow-up photo can be checked at the same spot.",
        "We do NOT track your location in the background at any time.",
        "We do NOT sell or share your location with advertisers.",
        "Location data is used only to verify green actions and trees.",
      ],
    },
    {
      icon: Camera,
      title: "Camera and Photos",
      content: [
        "We access your camera when you use the Tree Planting feature to photograph and verify a tree you have planted.",
        "We access your camera when you attach photos or videos to EcoHub climate action posts.",
        "Photos are stored securely in our cloud storage. They are used only within Eco App for green action verification and social features.",
        "We do not use your photos for any advertising or third-party purposes.",
      ],
    },
    {
      icon: Eye,
      title: "Advertising — Google AdMob",
      content: [
        "We use Google AdMob to show ads in the app. AdMob may collect your device advertising identifier (IDFA on iOS, GAID on Android) to show and measure ads.",
        "In the EEA, the UK and Switzerland we ask for your consent first. You can change your choice any time in the app, in Settings under \"Privacy choices for ads\".",
        "Watching an optional ad can unlock a profile badge. Ads never pay out ECOIN or ECO points.",
        "On iOS, we request your permission through Apple's App Tracking Transparency (ATT) framework before any advertising identifier is used. You can decline tracking and still use all app features.",
        "You can opt out of personalised ads at any time in your device Settings → Privacy & Security → Tracking (iOS) or Settings → Google → Ads (Android).",
        "We do not sell your personal data to advertisers.",
      ],
    },
    {
      icon: Bell,
      title: "Notifications",
      content: [
        "We send push, email, and SMS notifications to remind you about earning sessions, streak progress, and important account updates.",
        "You can disable any notification channel from Settings at any time.",
        "We never share your phone number or email address with advertisers.",
      ],
    },
    {
      icon: Cookie,
      title: "Data Storage & Security",
      content: [
        "Your data is stored with Supabase and sent over encrypted connections.",
        "Passwords are hashed and never stored in plain text.",
        "We implement Row Level Security (RLS) to ensure you can only access your own data.",
                "Data is retained as long as your account is active or as required by law.",
      ],
    },
    {
      icon: Users,
      title: "Data Sharing",
      content: [
        "We do not sell your personal information to third parties.",
        "Public leaderboard data (username, country, earning stats) is visible to other users.",
        "We may share anonymized, aggregated data for research and product improvement reporting.",
        "Service providers process data on our behalf: Supabase (accounts, activity and photos), OneSignal (push notifications) and Google AdMob (ads).",
        "We may disclose information if required by law or to protect our rights and safety.",
      ],
    },
    {
      icon: Shield,
      title: "Your Rights",
      content: [
        "Access: Request a copy of your personal data at any time.",
        "Correction: Update or correct inaccurate information in your profile.",
        "Deletion: Delete your account in the app under Settings, or email us. To have your tree photos removed as well, email us.",
        "Portability: Export your transaction history and earning data.",
        "Opt-out: Disable personalized ads and optional notifications.",
        "For GDPR users: You have additional rights under European data protection law.",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background overflow-y-auto">
      {/* Public top nav — works without login */}
      <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
              E
            </div>
            <span className="font-semibold">Eco App</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/privacy-policy" className="text-primary hover:underline">Privacy</Link>
            <Link to="/support" className="text-muted-foreground hover:text-foreground">Support</Link>
          </div>
        </div>
      </nav>

      {/* Page header */}
      <div className="border-b border-border">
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
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Your Privacy Matters</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Eco App is committed to protecting your privacy. This policy explains how we collect,
            use, and safeguard your information when you use our ECOIN earning rewards and redemption services.
            By using Eco App, you agree to the practices described in this policy.
          </p>
        </div>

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

        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Children's Privacy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {appName} is not intended for children under 13 years of age (or 16 in the European Economic Area).
            We do not knowingly collect personal information from children. If you are a parent or guardian
            and believe your child has provided us with personal information, please contact us immediately
            and we will delete such information.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">International Data Transfers</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your information may be transferred to and processed in countries other than your own.
            We ensure appropriate safeguards are in place to protect your data in accordance with
            applicable data protection laws, including standard contractual clauses where required.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-3">Changes to This Policy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We may update this privacy policy from time to time. We will notify you of any material changes
            by posting the new policy on this page, updating the "Last updated" date, and where appropriate,
            sending you a notification.
          </p>
        </div>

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
            <p>
              <span className="text-muted-foreground">Email:</span>{" "}
              <a href={`mailto:${companyEmail}`} className="text-primary hover:underline">
                {companyEmail}
              </a>
            </p>
            <p className="text-muted-foreground mt-2">Response time: Within 30 days of receiving your request.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
