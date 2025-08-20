import { useState } from "react";
import { Globe, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const { currentLanguage, changeLanguage, t } = useLanguage();
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(currentLanguage);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredLanguages = languages.filter(language =>
    language.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    language.nativeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    language.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <DialogTitle className="text-xl font-bold">{t('modal.language_title')}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Select your preferred language to get started with Eco App
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('modal.search_placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-background/50 border-border"
          />
        </div>

        <div className="max-h-80 overflow-y-auto mb-4">
          {filteredLanguages.length > 0 ? (
            filteredLanguages.map((language) => (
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
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{t('modal.no_languages')}</p>
            </div>
          )}
        </div>

        {/* Floating Continue Button */}
        {selectedLanguage && (
          <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm border-t border-border pt-4 mt-4">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  localStorage.setItem('hasSelectedLanguage', 'true');
                  onClose();
                }}
                className="flex-1"
              >
                {t('modal.skip')}
              </Button>
              <Button
                onClick={handleConfirm}
                className="flex-1 bg-primary hover:bg-primary/90 animate-fade-in"
              >
                {t('modal.continue')} with {selectedLanguage.name}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default LanguageSelectionModal;
