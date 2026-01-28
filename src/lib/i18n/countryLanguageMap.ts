import { CountryLanguageMapping } from './types';

// Country code to primary language(s) mapping
// ISO 3166-1 alpha-2 country codes -> ISO 639-1 language codes
export const countryLanguageMap: Record<string, CountryLanguageMapping> = {
  // English-speaking countries
  US: { primary: "en" },
  GB: { primary: "en" },
  AU: { primary: "en" },
  NZ: { primary: "en" },
  IE: { primary: "en" },
  CA: { primary: "en", alternatives: ["fr"] },
  ZA: { primary: "en", alternatives: ["af", "zu", "xh"] },
  NG: { primary: "en", alternatives: ["yo", "ha", "ig"] },
  GH: { primary: "en" },
  KE: { primary: "en", alternatives: ["sw"] },
  UG: { primary: "en", alternatives: ["sw"] },
  TZ: { primary: "sw", alternatives: ["en"] },
  ZM: { primary: "en" },
  ZW: { primary: "en" },
  JM: { primary: "en" },
  TT: { primary: "en" },
  SG: { primary: "en", alternatives: ["zh", "ms", "ta"] },
  PH: { primary: "en", alternatives: ["tl"] },
  IN: { primary: "hi", alternatives: ["en", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa"] },
  PK: { primary: "ur", alternatives: ["en"] },
  
  // Spanish-speaking countries
  ES: { primary: "es" },
  MX: { primary: "es" },
  AR: { primary: "es" },
  CO: { primary: "es" },
  PE: { primary: "es" },
  VE: { primary: "es" },
  CL: { primary: "es" },
  EC: { primary: "es" },
  GT: { primary: "es" },
  CU: { primary: "es" },
  BO: { primary: "es" },
  DO: { primary: "es" },
  HN: { primary: "es" },
  PY: { primary: "es" },
  SV: { primary: "es" },
  NI: { primary: "es" },
  CR: { primary: "es" },
  PA: { primary: "es" },
  UY: { primary: "es" },
  PR: { primary: "es", alternatives: ["en"] },
  
  // Portuguese-speaking countries
  BR: { primary: "pt" },
  PT: { primary: "pt" },
  AO: { primary: "pt" },
  MZ: { primary: "pt" },
  GW: { primary: "pt" },
  CV: { primary: "pt" },
  ST: { primary: "pt" },
  
  // French-speaking countries
  FR: { primary: "fr" },
  BE: { primary: "fr", alternatives: ["nl", "de"] },
  CH: { primary: "de", alternatives: ["fr", "it"] },
  LU: { primary: "fr", alternatives: ["de"] },
  SN: { primary: "fr" },
  CI: { primary: "fr" },
  ML: { primary: "fr" },
  BF: { primary: "fr" },
  NE: { primary: "fr" },
  TG: { primary: "fr" },
  BJ: { primary: "fr" },
  CM: { primary: "fr", alternatives: ["en"] },
  CD: { primary: "fr" },
  CG: { primary: "fr" },
  GA: { primary: "fr" },
  MG: { primary: "fr" },
  HT: { primary: "fr" },
  RW: { primary: "fr", alternatives: ["en"] },
  
  // German-speaking countries
  DE: { primary: "de" },
  AT: { primary: "de" },
  LI: { primary: "de" },
  
  // Arabic-speaking countries
  SA: { primary: "ar" },
  AE: { primary: "ar" },
  EG: { primary: "ar" },
  IQ: { primary: "ar" },
  MA: { primary: "ar", alternatives: ["fr"] },
  DZ: { primary: "ar", alternatives: ["fr"] },
  SD: { primary: "ar" },
  YE: { primary: "ar" },
  SY: { primary: "ar" },
  TN: { primary: "ar", alternatives: ["fr"] },
  JO: { primary: "ar" },
  LB: { primary: "ar", alternatives: ["fr"] },
  LY: { primary: "ar" },
  OM: { primary: "ar" },
  KW: { primary: "ar" },
  QA: { primary: "ar" },
  BH: { primary: "ar" },
  PS: { primary: "ar" },
  
  // East Asian
  CN: { primary: "zh" },
  TW: { primary: "zh" },
  HK: { primary: "zh", alternatives: ["en"] },
  MO: { primary: "zh", alternatives: ["pt"] },
  JP: { primary: "ja" },
  KR: { primary: "ko" },
  KP: { primary: "ko" },
  MN: { primary: "mn" },
  
  // Southeast Asian
  ID: { primary: "id" },
  MY: { primary: "ms", alternatives: ["en", "zh", "ta"] },
  BN: { primary: "ms" },
  TH: { primary: "th" },
  VN: { primary: "vi" },
  MM: { primary: "my" },
  KH: { primary: "km" },
  LA: { primary: "lo" },
  
  // South Asian
  BD: { primary: "bn" },
  NP: { primary: "ne" },
  LK: { primary: "si", alternatives: ["ta", "en"] },
  
  // Central Asian
  KZ: { primary: "kk", alternatives: ["ru"] },
  UZ: { primary: "uz", alternatives: ["ru"] },
  TM: { primary: "tk" },
  TJ: { primary: "tg", alternatives: ["ru"] },
  KG: { primary: "ky", alternatives: ["ru"] },
  AF: { primary: "fa", alternatives: ["ps"] },
  
  // Eastern European
  RU: { primary: "ru" },
  BY: { primary: "ru", alternatives: ["be"] },
  UA: { primary: "uk", alternatives: ["ru"] },
  PL: { primary: "pl" },
  CZ: { primary: "cs" },
  SK: { primary: "sk" },
  HU: { primary: "hu" },
  RO: { primary: "ro" },
  MD: { primary: "ro", alternatives: ["ru"] },
  BG: { primary: "bg" },
  
  // Balkans
  HR: { primary: "hr" },
  RS: { primary: "sr" },
  BA: { primary: "bs", alternatives: ["hr", "sr"] },
  ME: { primary: "sr" },
  SI: { primary: "sl" },
  MK: { primary: "mk" },
  AL: { primary: "sq" },
  XK: { primary: "sq", alternatives: ["sr"] },
  
  // Baltic
  EE: { primary: "et" },
  LV: { primary: "lv" },
  LT: { primary: "lt" },
  
  // Nordics
  SE: { primary: "sv" },
  NO: { primary: "no" },
  DK: { primary: "da" },
  FI: { primary: "fi", alternatives: ["sv"] },
  IS: { primary: "is" },
  
  // Other European
  NL: { primary: "nl" },
  IT: { primary: "it" },
  GR: { primary: "el" },
  CY: { primary: "el", alternatives: ["tr"] },
  TR: { primary: "tr" },
  
  // Middle East
  IR: { primary: "fa" },
  IL: { primary: "he", alternatives: ["ar"] },
  
  // Caucasus
  GE: { primary: "ka" },
  AM: { primary: "hy" },
  AZ: { primary: "az" },
  
  // Africa
  ET: { primary: "am" },
  ER: { primary: "en" },
  SO: { primary: "so" },
  DJ: { primary: "fr", alternatives: ["ar", "so"] },
  
  // Default fallback
};

// Get language for a country
export const getLanguageForCountry = (countryCode: string): CountryLanguageMapping => {
  return countryLanguageMap[countryCode] || { primary: "en" };
};

// Get all alternative languages for a country
export const getAlternativeLanguages = (countryCode: string): string[] => {
  const mapping = countryLanguageMap[countryCode];
  return mapping?.alternatives || [];
};
