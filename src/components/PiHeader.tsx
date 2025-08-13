import { Link } from "react-router-dom";
import { Zap, Flame, TrendingUp } from "lucide-react";
import { useState, useEffect } from "react";

const PiHeader = () => {
  const [streak, setStreak] = useState(0);
  const [coins, setCoins] = useState(0);

  useEffect(() => {
    // Simulate getting streak data from localStorage or API
    const savedStreak = localStorage.getItem('miningStreak') || '7';
    const savedCoins = localStorage.getItem('totalCoins') || '1247';
    setStreak(parseInt(savedStreak));
    setCoins(parseInt(savedCoins));
  }, []);

  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-background">
      {/* Animated background particles */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-10 left-10 w-2 h-2 bg-primary/30 rounded-full animate-pulse"></div>
        <div className="absolute top-20 right-20 w-1 h-1 bg-primary-bright/40 rounded-full animate-pulse delay-300"></div>
        <div className="absolute bottom-10 left-20 w-3 h-3 bg-primary/20 rounded-full animate-pulse delay-700"></div>
        <div className="absolute bottom-20 right-10 w-1.5 h-1.5 bg-primary-bright/30 rounded-full animate-pulse delay-500"></div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center text-center relative">
        {/* Streak and Stats */}
        <div className="flex items-center gap-6 mb-8">
          <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-medium text-foreground">{streak} day streak</span>
          </div>
          <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-foreground">{coins.toLocaleString()} coins</span>
          </div>
        </div>

        {/* Enhanced Mining Button */}
        <Link
          to="/mine"
          aria-label="Start mining"
          className="group relative block h-44 w-44 md:h-60 md:w-60 rounded-full bg-gradient-to-br from-primary via-primary-bright to-primary text-primary-foreground shadow-2xl hover:shadow-primary/20 transition-all duration-500 hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background animate-pulse"
        >
          {/* Outer glow ring */}
          <div className="absolute -inset-4 rounded-full bg-gradient-to-br from-primary/30 to-primary-bright/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-lg"></div>
          
          {/* Inner glow effect */}
          <div
            className="absolute inset-2 rounded-full bg-gradient-to-br from-white/20 to-white/5 opacity-0 group-hover:opacity-100 transition-all duration-300"
            aria-hidden="true"
          />
          
          {/* Rotating border */}
          <div className="absolute inset-0 rounded-full border-2 border-white/20 group-hover:border-white/40 transition-colors duration-300"></div>
          
          {/* Main content */}
          <div className="h-full w-full rounded-full flex flex-col items-center justify-center relative z-10">
            <div className="relative">
              <Zap className="w-8 h-8 md:w-10 md:h-10 mb-3 group-hover:scale-125 transition-transform duration-300" />
              {/* Lightning spark effect */}
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping"></div>
            </div>
            <span className="text-lg md:text-xl font-bold tracking-wide">Start Mining</span>
            <span className="text-xs md:text-sm opacity-90 mt-1">Earn EcoCoins</span>
          </div>
          
          {/* Ripple effect */}
          <div className="absolute inset-0 rounded-full bg-white/10 scale-0 group-active:scale-100 transition-transform duration-200"></div>
        </Link>

        <div className="mt-6 space-y-2">
          <p className="text-base md:text-lg text-muted-foreground font-medium">
            Tap to mine ecoin and fund verified climate projects
          </p>
          <p className="text-xs md:text-sm text-muted-foreground/70">
            Keep your streak alive • Mine daily for bonus rewards
          </p>
        </div>
      </div>
    </header>
  );
};

export default PiHeader;
