import { useState } from "react";
import { Button } from "./ui/button";
import { MessageCircle, Shield, Users, Zap, Send } from "lucide-react";
import { useMining } from "@/contexts/MiningContext";
import { useNavigate } from "react-router-dom";

interface FloatingButtonsProps {
  onChatClick: () => void;
  onSecurityClick: () => void;
  onTeamClick: () => void;
  onInviteClick: () => void;
}

export const FloatingButtons = ({
  onChatClick,
  onSecurityClick,
  onTeamClick,
  onInviteClick,
}: FloatingButtonsProps) => {
  const { miningRate } = useMining();
  const navigate = useNavigate();

  return (
    <div className="fixed right-2 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-4">
      {/* Chat */}
      <Button
        variant="ghost"
        size="icon"
        className="w-14 h-14 rounded-full bg-white/8 border border-primary/30 hover:bg-white/12 hover:border-primary/50 hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_8px_rgba(0,255,156,0.4)] hover:shadow-[0_0_15px_rgba(0,255,156,0.6)] button-ripple"
        onClick={onChatClick}
        title="Chat"
      >
        <MessageCircle className="w-5 h-5 text-foreground" />
      </Button>

      {/* Security */}
      <Button
        variant="ghost"
        size="icon"
        className="w-14 h-14 rounded-full bg-white/8 border border-primary/30 hover:bg-white/12 hover:border-primary/50 hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_8px_rgba(0,255,156,0.4)] hover:shadow-[0_0_15px_rgba(0,255,156,0.6)] button-ripple"
        onClick={onSecurityClick}
        title="Security"
      >
        <Shield className="w-5 h-5 text-foreground" />
      </Button>

      {/* Team */}
      <Button
        variant="ghost"
        size="icon"
        className="w-14 h-14 rounded-full bg-white/8 border border-primary/30 hover:bg-white/12 hover:border-primary/50 hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_8px_rgba(0,255,156,0.4)] hover:shadow-[0_0_15px_rgba(0,255,156,0.6)] relative button-ripple"
        onClick={() => navigate("/team")}
        title="Team"
      >
        <Users className="w-5 h-5 text-foreground" />
        <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold shadow-[0_0_10px_rgba(0,255,156,0.5)]">
          3
        </span>
      </Button>

      {/* Mining Rate */}
      <Button
        variant="ghost"
        size="icon"
        className="w-14 h-14 rounded-full bg-white/8 border border-primary/30 hover:bg-white/12 hover:border-primary/50 hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_8px_rgba(0,255,156,0.4)] hover:shadow-[0_0_15px_rgba(0,255,156,0.6)] button-ripple"
        title={`${miningRate.toFixed(6)} E-coin/h`}
      >
        <div className="flex flex-col items-center gap-0.5">
          <Zap className="w-4 h-4 text-foreground" />
          <span className="text-[8px] font-semibold text-foreground leading-none">
            {miningRate.toFixed(3)}
          </span>
        </div>
      </Button>

      {/* Send/Invite */}
      <Button
        variant="ghost"
        size="icon"
        className="w-14 h-14 rounded-full bg-white/8 border border-primary/30 hover:bg-white/12 hover:border-primary/50 hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_8px_rgba(0,255,156,0.4)] hover:shadow-[0_0_15px_rgba(0,255,156,0.6)] button-ripple"
        onClick={onInviteClick}
        title="Invite Friends"
      >
        <Send className="w-5 h-5 text-foreground" />
      </Button>
    </div>
  );
};
