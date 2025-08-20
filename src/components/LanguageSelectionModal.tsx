import { useState } from "react";
import { Globe, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage, languages, Language } from "@/contexts/LanguageContext";

interface LanguageSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LanguageSelectionModal = ({ isOpen, onClose }: LanguageSelectionModalProps) => {
  const { currentLanguage, changeLanguage } = useLanguage();
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(currentLanguage);

  const handleConfirm = () => {
    changeLanguage(selectedLanguage);
    localStorage.setItem('hasSelectedLanguage', 'true');
    onClose();
  };


  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-hidden bg-background/95 backdrop-blur-md border border-border shadow-2xl">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Globe className="w-8 h-8 text-primary" />
          </div>
          <DialogTitle className="text-xl font-bold">Choose Your Language</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Select your preferred language to get started with Eco App
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-80 overflow-y-auto">
          {languages.map((language) => (
            <button
              key={language.code}
              onClick={() => setSelectedLanguage(language)}
              className={`w-full flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-accent transition-colors ${
                selectedLanguage.code === language.code ? 'bg-accent' : ''
              }`}
            >
              <span className="text-sm font-medium">{language.name}</span>
              <span className="text-xs text-muted-foreground">{language.nativeName}</span>
            </button>
          ))}
        </div>

        <div className="flex gap-3 pt-4">
          <Button
            variant="outline"
            onClick={() => {
              localStorage.setItem('hasSelectedLanguage', 'true');
              onClose();
            }}
            className="flex-1"
          >
            Skip
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LanguageSelectionModal;
