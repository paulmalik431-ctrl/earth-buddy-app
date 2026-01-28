import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Language, RegionalFormat } from '@/lib/i18n/types';
import { 
  languages, 
  defaultLanguage, 
  getLanguageByCode 
} from '@/lib/i18n/languages';
import { 
  getLanguageForCountry, 
  getAlternativeLanguages 
} from '@/lib/i18n/countryLanguageMap';
import { 
  getRegionalFormat, 
  formatNumber as formatNum, 
  formatCurrency as formatCurr, 
  formatDate as formatD, 
  formatTime as formatT
} from '@/lib/i18n/regionalFormats';
import { getTranslation } from '@/lib/i18n/translations';

// Re-export for convenience
export { languages } from '@/lib/i18n/languages';
export type { Language } from '@/lib/i18n/types';

interface LanguageContextType {
  // Current language state
  currentLanguage: Language;
  currentCountry: string;
  regionalFormat: RegionalFormat;
  
  // Language management
  changeLanguage: (language: Language) => void;
  setCountry: (countryCode: string) => void;
  setLanguageByCountry: (countryCode: string) => void;
  
  // Translation function
  t: (key: string, params?: Record<string, string | number>) => string;
  
  // Formatting functions
  formatNumber: (value: number) => string;
  formatCurrency: (value: number) => string;
  formatDate: (date: Date) => string;
  formatTime: (date: Date) => string;
  
  // Alternative languages for the current country
  alternativeLanguages: Language[];
  
  // RTL support
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

// Shorthand hook for just translation function
export const useTranslation = () => {
  const { t, currentLanguage } = useLanguage();
  return { t, lang: currentLanguage.code };
};

interface LanguageProviderProps {
  children: React.ReactNode;
}

const STORAGE_KEY_LANGUAGE = 'eco_app_language';
const STORAGE_KEY_COUNTRY = 'eco_app_country';

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState<Language>(defaultLanguage);
  const [currentCountry, setCurrentCountry] = useState<string>('US');

  // Load saved preferences on mount
  useEffect(() => {
    const savedLanguage = localStorage.getItem(STORAGE_KEY_LANGUAGE);
    const savedCountry = localStorage.getItem(STORAGE_KEY_COUNTRY);
    
    if (savedLanguage) {
      try {
        const parsed = JSON.parse(savedLanguage);
        const found = getLanguageByCode(parsed.code);
        if (found) {
          setCurrentLanguage(found);
        }
      } catch (error) {
        console.debug('Error parsing saved language:', error);
        localStorage.removeItem(STORAGE_KEY_LANGUAGE);
      }
    }
    
    if (savedCountry) {
      setCurrentCountry(savedCountry);
    }
  }, []);

  // Update document direction for RTL languages
  useEffect(() => {
    const isRTL = currentLanguage.rtl === true;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLanguage.code;
  }, [currentLanguage]);

  // Change language and persist
  const changeLanguage = useCallback((language: Language) => {
    setCurrentLanguage(language);
    localStorage.setItem(STORAGE_KEY_LANGUAGE, JSON.stringify(language));
  }, []);

  // Set country and persist
  const setCountry = useCallback((countryCode: string) => {
    setCurrentCountry(countryCode);
    localStorage.setItem(STORAGE_KEY_COUNTRY, countryCode);
  }, []);

  // Automatically set language based on country (used during onboarding)
  const setLanguageByCountry = useCallback((countryCode: string) => {
    // Set country first
    setCurrentCountry(countryCode);
    localStorage.setItem(STORAGE_KEY_COUNTRY, countryCode);
    
    // Get primary language for this country
    const mapping = getLanguageForCountry(countryCode);
    const language = getLanguageByCode(mapping.primary);
    
    if (language) {
      setCurrentLanguage(language);
      localStorage.setItem(STORAGE_KEY_LANGUAGE, JSON.stringify(language));
    }
  }, []);

  // Translation function with parameter interpolation
  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    let text = getTranslation(currentLanguage.code, key);
    
    // Interpolate parameters: {{paramName}}
    if (params) {
      Object.entries(params).forEach(([paramKey, value]) => {
        text = text.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(value));
      });
    }
    
    return text;
  }, [currentLanguage.code]);

  // Regional formatting functions
  const formatNumber = useCallback((value: number): string => {
    return formatNum(value, currentCountry);
  }, [currentCountry]);

  const formatCurrency = useCallback((value: number): string => {
    return formatCurr(value, currentCountry);
  }, [currentCountry]);

  const formatDate = useCallback((date: Date): string => {
    return formatD(date, currentCountry);
  }, [currentCountry]);

  const formatTime = useCallback((date: Date): string => {
    return formatT(date, currentCountry);
  }, [currentCountry]);

  // Get alternative languages for current country
  const alternativeLanguages = useMemo((): Language[] => {
    const altCodes = getAlternativeLanguages(currentCountry);
    return altCodes
      .map(code => getLanguageByCode(code))
      .filter((lang): lang is Language => lang !== undefined);
  }, [currentCountry]);

  // Get regional format for current country
  const regionalFormat = useMemo(() => {
    return getRegionalFormat(currentCountry);
  }, [currentCountry]);

  // Check if current language is RTL
  const isRTL = currentLanguage.rtl === true;

  const value = useMemo(() => ({
    currentLanguage,
    currentCountry,
    regionalFormat,
    changeLanguage,
    setCountry,
    setLanguageByCountry,
    t,
    formatNumber,
    formatCurrency,
    formatDate,
    formatTime,
    alternativeLanguages,
    isRTL,
  }), [
    currentLanguage,
    currentCountry,
    regionalFormat,
    changeLanguage,
    setCountry,
    setLanguageByCountry,
    t,
    formatNumber,
    formatCurrency,
    formatDate,
    formatTime,
    alternativeLanguages,
    isRTL,
  ]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
