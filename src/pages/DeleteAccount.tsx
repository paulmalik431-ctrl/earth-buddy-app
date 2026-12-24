import { Link } from "react-router-dom";

/**
 * Public account deletion page — linked from the Google Play Data safety section.
 * Accessible at /delete-account without login.
 */
export default function DeleteAccount() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground overflow-y-auto">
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
            <Link to="/support" className="text-muted-foreground hover:text-foreground">Support</Link>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-5 py-10 space-y-8">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">Delete your ECO App account</h1>
          <p className="mt-2 text-muted-foreground">
            You can delete your ECO App account and its data at any time, from the app or by email.
          </p>
        </header>

        <section>
          <h2 className="text-xl font-bold mb-3">In the app</h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Open ECO App and sign in.</li>
            <li>Open Settings from your profile.</li>
            <li>Tap Delete my account, then confirm.</li>
          </ol>
          <p className="mt-3 text-muted-foreground">Your account is deleted straight away. This cannot be undone.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-3">By email</h2>
          <p>
            Email{" "}
            <a href="mailto:info@ecotechnologiesgroup.com?subject=Delete%20my%20ECO%20App%20account" className="text-primary underline underline-offset-4">
              info@ecotechnologiesgroup.com
            </a>{" "}
            from the address you signed up with, with the subject "Delete my ECO App account". We delete it within 30 days and reply to confirm.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-3">What is deleted</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Your account, email address and password</li>
            <li>Your profile: name, country and avatar</li>
            <li>Your ECOIN balance, earning sessions, streaks and activity history</li>
            <li>Your tree photos and their locations, when you ask by email</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-3">What is kept</h2>
          <p>
            We keep only records the law requires us to keep, for as long as it requires.
          </p>
        </section>
      </div>
    </div>
  );
}
