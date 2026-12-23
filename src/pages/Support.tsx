import { Link } from "react-router-dom";

/**
 * Public Support page — required by Apple App Store.
 * Accessible at /support without login.
 */
export default function Support() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground overflow-y-auto">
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
            <Link to="/privacy-policy" className="text-muted-foreground hover:text-foreground">Privacy</Link>
            <Link to="/support" className="text-primary hover:underline">Support</Link>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-5 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Eco App Support</h1>
          <p className="mt-2 text-muted-foreground">
            We're here to help. Reach out anytime.
          </p>
        </header>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-3">Contact</h2>
          <p>
            Email:{" "}
            <a
              href="mailto:info@ecotechnologiesgroup.com"
              className="text-primary underline underline-offset-4"
            >
              info@ecotechnologiesgroup.com
            </a>
          </p>
        </section>

        <section className="space-y-6">
          <h2 className="text-xl font-bold">Frequently Asked Questions</h2>

          <div>
            <h3 className="font-semibold mb-1">How do I earn EcoPoints?</h3>
            <p className="text-muted-foreground">
              Tap the globe on the Home screen to start an earning session.
              Complete it to earn EcoPoints added to your balance.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-1">How does the 365-day streak work?</h3>
            <p className="text-muted-foreground">
              Completing at least one earning session per day maintains your
              streak. Reach 365 consecutive days to unlock redemption.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-1">How do I plant a tree?</h3>
            <p className="text-muted-foreground">
              Tap the Plant button on the Home screen, take a photo of your
              tree with GPS, and submit. Rewards are credited after 30-day
              satellite verification.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-1">How do I contact support?</h3>
            <p className="text-muted-foreground">
              Email us at{" "}
              <a
                href="mailto:info@ecotechnologiesgroup.com"
                className="text-primary underline underline-offset-4"
              >
                info@ecotechnologiesgroup.com
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
