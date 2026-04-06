// Translation index - aggregates all translation files
import { en } from './en';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { sw } from './sw';
import { ar } from './ar';
import { zh } from './zh';
import { de } from './de';
import { it } from './it';
import { nl } from './nl';

// All translations dictionary
export const translations: Record<string, Record<string, string>> = {
  en,
  es,
  pt,
  fr,
  sw,
  ar,
  zh,
  de,
  it,
  nl,
  // Fallback mappings for languages without full translations
  ja: { ...en },
  ko: { ...en },
  hi: { ...en },
  bn: { ...en },
  ur: { ...ar }, // RTL
  id: { ...en },
  ms: { ...en },
  th: { ...en },
  vi: { ...en },
  tl: { ...en },
  tr: { ...en },
  pl: { ...en },
  sv: { ...en },
  no: { ...en },
  da: { ...en },
  fi: { ...en },
  ru: { ...en },
  he: { ...ar }, // RTL
  fa: { ...ar }, // RTL
};

// Get translation for a key in a specific language
export const getTranslation = (langCode: string, key: string): string => {
  const langTranslations = translations[langCode] || translations.en;
  return langTranslations[key] || translations.en[key] || key;
};

// Check if a language has full translations
export const hasFullTranslations = (langCode: string): boolean => {
  const fullLanguages = ['en', 'es', 'pt', 'fr', 'sw', 'ar', 'zh', 'de', 'it', 'nl'];
  return fullLanguages.includes(langCode);
};

// Get all available translation keys (for dev panel)
export const getAllTranslationKeys = (): string[] => {
  return Object.keys(en);
};

export { en, es, pt, fr, sw, ar, zh, de, it, nl };
