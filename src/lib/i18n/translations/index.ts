// Translation index - aggregates all translation files
import { en } from './en';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { sw } from './sw';
import { ar } from './ar';
import { zh } from './zh';

// All translations dictionary
export const translations: Record<string, Record<string, string>> = {
  en,
  es,
  pt,
  fr,
  sw,
  ar,
  zh,
  // Fallback mappings for languages without full translations
  // These use the closest major language as base
  de: { ...en }, // German - falls back to English for now
  it: { ...en }, // Italian - falls back to English
  ja: { ...en }, // Japanese - falls back to English
  ko: { ...en }, // Korean - falls back to English
  hi: { ...en }, // Hindi - falls back to English
  bn: { ...en }, // Bengali - falls back to English
  ur: { ...ar }, // Urdu - falls back to Arabic (RTL)
  id: { ...en }, // Indonesian - falls back to English
  ms: { ...en }, // Malay - falls back to English
  th: { ...en }, // Thai - falls back to English
  vi: { ...en }, // Vietnamese - falls back to English
  tl: { ...en }, // Filipino - falls back to English
  tr: { ...en }, // Turkish - falls back to English
  pl: { ...en }, // Polish - falls back to English
  nl: { ...en }, // Dutch - falls back to English
  sv: { ...en }, // Swedish - falls back to English
  no: { ...en }, // Norwegian - falls back to English
  da: { ...en }, // Danish - falls back to English
  fi: { ...en }, // Finnish - falls back to English
  ru: { ...en }, // Russian - falls back to English
  he: { ...ar }, // Hebrew - falls back to Arabic (RTL)
  fa: { ...ar }, // Persian - falls back to Arabic (RTL)
};

// Get translation for a key in a specific language
export const getTranslation = (langCode: string, key: string): string => {
  const langTranslations = translations[langCode] || translations.en;
  return langTranslations[key] || translations.en[key] || key;
};

// Check if a language has full translations
export const hasFullTranslations = (langCode: string): boolean => {
  const fullLanguages = ['en', 'es', 'pt', 'fr', 'sw', 'ar', 'zh'];
  return fullLanguages.includes(langCode);
};

// Get all available translation keys (for dev panel)
export const getAllTranslationKeys = (): string[] => {
  return Object.keys(en);
};

export { en, es, pt, fr, sw, ar, zh };
