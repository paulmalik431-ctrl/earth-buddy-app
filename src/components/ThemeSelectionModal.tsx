import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface ThemeSelectionModalProps {
  open: boolean;
  onComplete: () => void;
}

export const ThemeSelectionModal = ({ open, onComplete }: ThemeSelectionModalProps) => {
  const { setTheme } = useTheme();
  const [autoSync, setAutoSync] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<"light" | "dark">("light");

  const handleComplete = () => {
    if (autoSync) {
      setTheme("system");
    } else {
      setTheme(selectedTheme);
    }
    localStorage.setItem("theme-selection-completed", "true");
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md bg-gradient-to-br from-background to-background-end border-primary/20 backdrop-blur-xl [&>button]:hidden"
      >
        <div className="space-y-6 py-4">
          <div className="text-center space-y-2">
            <div className="text-4xl mb-4 animate-bounce">🌿</div>
            <h2 className="text-2xl font-bold text-foreground">Choose Your Theme</h2>
            <p className="text-muted-foreground text-sm">
              Customize your Eco App experience
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Light Mode Option */}
            <button
              onClick={() => setSelectedTheme("light")}
              disabled={autoSync}
              className={`
                relative p-6 rounded-2xl border-2 transition-all duration-300
                ${autoSync ? "opacity-50 cursor-not-allowed" : "hover:scale-105"}
                ${selectedTheme === "light" && !autoSync
                  ? "border-primary bg-primary/10 shadow-[0_0_20px_rgba(0,180,90,0.3)]"
                  : "border-border bg-card hover:border-primary/50"
                }
              `}
            >
              <div className="space-y-3">
                <Sun className="w-12 h-12 mx-auto text-yellow-500" />
                <div>
                  <div className="font-semibold text-foreground">Light Mode</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Fresh & Clean
                  </div>
                </div>
              </div>
            </button>

            {/* Dark Mode Option */}
            <button
              onClick={() => setSelectedTheme("dark")}
              disabled={autoSync}
              className={`
                relative p-6 rounded-2xl border-2 transition-all duration-300
                ${autoSync ? "opacity-50 cursor-not-allowed" : "hover:scale-105"}
                ${selectedTheme === "dark" && !autoSync
                  ? "border-primary bg-primary/10 shadow-[0_0_20px_rgba(0,180,90,0.3)]"
                  : "border-border bg-card hover:border-primary/50"
                }
              `}
            >
              <div className="space-y-3">
                <Moon className="w-12 h-12 mx-auto text-primary" />
                <div>
                  <div className="font-semibold text-foreground">Dark Mode</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Eco Night
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Auto-sync Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
            <Label htmlFor="auto-sync" className="text-sm font-medium text-foreground cursor-pointer">
              Automatically match my device settings
            </Label>
            <Switch
              id="auto-sync"
              checked={autoSync}
              onCheckedChange={setAutoSync}
            />
          </div>

          {/* Continue Button */}
          <Button
            onClick={handleComplete}
            className="w-full h-12 text-base font-semibold bg-gradient-to-r from-primary to-primary-dark hover:shadow-[0_0_20px_rgba(0,180,90,0.5)] transition-all duration-300"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
