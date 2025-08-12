import { Link } from "react-router-dom";
import { Zap } from "lucide-react";

const PiHeader = () => {
  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-primary/15 via-primary/5 to-transparent">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col items-center text-center">
        <Link
          to="/mine"
          aria-label="Start mining"
          className="group relative block h-40 w-40 md:h-56 md:w-56 rounded-full bg-gradient-to-br from-primary to-primary-bright text-primary-foreground shadow-lg hover:shadow-xl transition-transform duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <div
            className="absolute inset-0 rounded-full bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-hidden="true"
          />
          <div className="h-full w-full rounded-full flex flex-col items-center justify-center">
            <Zap className="mb-2" />
            <span className="text-base md:text-lg font-semibold">Start Mining</span>
          </div>
        </Link>
        <p className="mt-4 text-sm md:text-base text-muted-foreground">
          Tap to earn points and fund verified climate projects.
        </p>
      </div>
    </header>
  );
};

export default PiHeader;
