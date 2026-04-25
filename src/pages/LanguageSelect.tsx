import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { getLanguageByCode } from "@/lib/i18n/languages";
import type { Language } from "@/lib/i18n/types";

type Option = {
  code: string;
  flag: string;
  name: string;
  nativeName: string;
};

// Curated, ordered list (most relevant first)
const OPTIONS: Option[] = [
  { code: "en", flag: "🇬🇧", name: "English", nativeName: "English" },
  { code: "sw", flag: "🇰🇪", name: "Swahili", nativeName: "Kiswahili" },
  { code: "fr", flag: "🇫🇷", name: "French", nativeName: "Français" },
  { code: "pt", flag: "🇵🇹", name: "Portuguese", nativeName: "Português" },
  { code: "es", flag: "🇪🇸", name: "Spanish", nativeName: "Español" },
  { code: "de", flag: "🇩🇪", name: "German", nativeName: "Deutsch" },
  { code: "hi", flag: "🇮🇳", name: "Hindi", nativeName: "हिन्दी" },
  { code: "ar", flag: "🇸🇦", name: "Arabic", nativeName: "العربية" },
  { code: "ja", flag: "🇯🇵", name: "Japanese", nativeName: "日本語" },
  { code: "ko", flag: "🇰🇷", name: "Korean", nativeName: "한국어" },
  { code: "it", flag: "🇮🇹", name: "Italian", nativeName: "Italiano" },
  { code: "zh", flag: "🇨🇳", name: "Chinese", nativeName: "中文" },
  { code: "id", flag: "🇮🇩", name: "Indonesian", nativeName: "Bahasa Indonesia" },
  { code: "tl", flag: "🇵🇭", name: "Filipino", nativeName: "Filipino" },
];

const LANGUAGE_PICKED_KEY = "eco_app_language_picked";

const LanguageSelect = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useLanguage();
  const [selected, setSelected] = useState<string>(currentLanguage?.code || "en");
  const [search, setSearch] = useState("");

  useEffect(() => {
    document.title = "Choose your language";
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return OPTIONS;
    return OPTIONS.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        o.nativeName.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSelect = (code: string) => {
    setSelected(code);
    // Apply language instantly (so Arabic flips to RTL right away)
    const lang: Language | undefined =
      getLanguageByCode(code) ??
      // fallback synthetic in case codes are missing in registry
      ({ code, name: code, nativeName: code } as Language);
    if (lang) changeLanguage(lang);
  };

  const handleContinue = () => {
    if (!selected) return;
    try {
      localStorage.setItem(LANGUAGE_PICKED_KEY, "1");
    } catch {}
    navigate("/", { replace: true });
  };

  return (
    <div
      className="min-h-screen flex flex-col px-5 safe-top safe-bottom pt-8 pb-28 animate-fade-in"
      style={{ background: "#000000" }}
    >
      {/* Header */}
      <div className="w-full max-w-md mx-auto">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
          style={{ background: "rgba(0,204,68,0.12)" }}
        >
          <Globe size={32} color="#00cc44" strokeWidth={2} />
        </div>
        <h1 className="text-[24px] font-bold text-white leading-tight">
          Choose your language
        </h1>
        <p className="mt-2 text-[14px] text-white/50">
          You can change this in Settings anytime
        </p>

        {/* Search */}
        <div className="relative mt-5">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            color="#666"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search language..."
            className="w-full h-12 pl-11 pr-4 text-[15px] text-white placeholder:text-white/40 outline-none"
            style={{
              background: "#111111",
              border: "1px solid #222222",
              borderRadius: 12,
            }}
          />
        </div>
      </div>

      {/* Grid */}
      <div className="w-full max-w-md mx-auto mt-5 flex-1">
        {filtered.length === 0 ? (
          <p className="text-center text-white/40 text-sm py-10">
            No languages found
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((opt) => {
              const isSelected = selected === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSelect(opt.code)}
                  className="relative text-left p-4 transition-all duration-150 active:scale-[0.97] touch-manipulation"
                  style={{
                    background: "#111111",
                    border: isSelected
                      ? "2px solid #00cc44"
                      : "2px solid transparent",
                    borderRadius: 14,
                    boxShadow: isSelected
                      ? "0 0 0 1px rgba(0,204,68,0.25)"
                      : "inset 0 0 0 1px #1f1f1f",
                  }}
                  aria-pressed={isSelected}
                >
                  {isSelected && (
                    <div
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center animate-fade-in"
                      style={{ background: "#00cc44" }}
                    >
                      <Check size={12} color="#000" strokeWidth={3} />
                    </div>
                  )}
                  <div className="text-[28px] leading-none mb-2" aria-hidden>
                    {opt.flag}
                  </div>
                  <div className="text-[15px] font-bold text-white leading-tight">
                    {opt.name}
                  </div>
                  <div className="text-[13px] text-white/50 mt-0.5 leading-tight">
                    {opt.nativeName}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fixed bottom CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 px-5 pb-6 pt-4 safe-bottom"
        style={{
          background:
            "linear-gradient(to top, #000 70%, rgba(0,0,0,0.6) 90%, transparent)",
        }}
      >
        <div className="max-w-md mx-auto">
          <Button
            onClick={handleContinue}
            disabled={!selected}
            className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform disabled:opacity-40"
            style={{ background: "#00cc44", color: "#000000" }}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LanguageSelect;
