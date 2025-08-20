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

  const popularLanguages = languages.filter(lang => 
    ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko', 'ar', 'hi'].includes(lang.code)
  );

  const otherLanguages = languages.filter(lang => 
    !['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko', 'ar', 'hi'].includes(lang.code)
  );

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

        <div className="space-y-4">
          {/* Popular Languages */}
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Popular Languages</h4>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {popularLanguages.map((language) => (
                <button
                  key={language.code}
                  onClick={() => setSelectedLanguage(language)}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 text-left hover:bg-accent ${
                    selectedLanguage.code === language.code
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{language.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{language.nativeName}</div>
                  </div>
                  {selectedLanguage.code === language.code && (
                    <Check className="w-4 h-4 text-primary flex-shrink-0 ml-2" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Other Languages */}
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Other Languages</h4>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {otherLanguages.map((language) => (
                <button
                  key={language.code}
                  onClick={() => setSelectedLanguage(language)}
                  className={`w-full flex items-center justify-between p-2 rounded-lg border transition-all duration-200 text-left hover:bg-accent ${
                    selectedLanguage.code === language.code
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium">{language.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">({language.nativeName})</span>
                  </div>
                  {selectedLanguage.code === language.code && (
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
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
