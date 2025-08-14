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

  const scrollToMining = () => {
    document.getElementById('mining')?.scrollIntoView({ behavior: 'smooth' });
  };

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
        <button
          onClick={scrollToMining}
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
          <div className="h-full w-full rounded-full flex flex-col items-center justify-center relative z-10 overflow-hidden">
            {/* Energy pulse background */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/2 via-transparent to-white/3 opacity-0 group-hover:opacity-30 transition-opacity duration-1000"></div>
            
            {/* Main icon container */}
            <div className="relative mb-2">
              {/* Icon glow backdrop */}
              <div className="absolute inset-0 bg-white/20 rounded-full blur-xl scale-150 opacity-0 group-hover:opacity-60 transition-all duration-500"></div>
              
              {/* Primary icon */}
              <div className="relative p-3 rounded-full bg-white/10 group-hover:bg-white/20 transition-all duration-300">
                <Zap className="w-6 h-6 md:w-8 md:h-8 group-hover:scale-110 transition-transform duration-300 drop-shadow-lg" />
              </div>
              
              {/* Multiple spark effects */}
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping"></div>
              <div className="absolute -bottom-1 -left-1 w-1.5 h-1.5 bg-blue-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-200"></div>
              <div className="absolute top-1 -left-2 w-1 h-1 bg-green-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-400"></div>
            </div>
            
            {/* Enhanced text content */}
            <div className="text-center space-y-1">
              <span className="block text-lg md:text-xl font-bold tracking-wide text-white drop-shadow-md group-hover:scale-105 transition-transform duration-300">
                Start Mining
              </span>
              <div className="flex items-center gap-1 justify-center">
                <span className="text-xs md:text-sm text-white/90 font-medium">Earn</span>
                <span className="text-xs md:text-sm text-yellow-300 font-bold">EcoCoins</span>
                <div className="w-1 h-1 bg-yellow-300 rounded-full animate-pulse"></div>
              </div>
            </div>
            
            {/* Floating energy particles */}
            <div className="absolute top-8 left-8 w-1 h-1 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-100"></div>
            <div className="absolute bottom-8 right-8 w-1.5 h-1.5 bg-white/30 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-300"></div>
            <div className="absolute top-16 right-12 w-0.5 h-0.5 bg-white/50 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-500"></div>
          </div>
          
          {/* Ripple effect */}
          <div className="absolute inset-0 rounded-full bg-white/10 scale-0 group-active:scale-100 transition-transform duration-200"></div>
        </button>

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
