import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager, Platform } from 'react-native';
import { ar } from './ar';
import { de } from './de';
import { en, type Dict, type Key } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { nl } from './nl';
import { pt } from './pt';
import { sw } from './sw';
import { zh } from './zh';

// The same 10 languages as the old app.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'sw', name: 'Kiswahili' },
  { code: 'fr', name: 'Français' },
  { code: 'pt', name: 'Português' },
  { code: 'es', name: 'Español' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ar', name: 'العربية' },
  { code: 'zh', name: '中文' },
  { code: 'it', name: 'Italiano' },
  { code: 'nl', name: 'Nederlands' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['code'];

const DICTS: Record<Lang, Dict> = { en, sw, fr, pt, es, de, ar, zh, it, nl };
const STORE_KEY = 'eco.lang';

const deviceLang = (): Lang => {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return (LANGUAGES.some((l) => l.code === code) ? code : 'en') as Lang;
};

/** The balance unit: ECOIN on Android, "ECO points" in the user's language on iOS (App Review 3.1.5). */
const unit = (d: Dict) => (Platform.OS === 'ios' ? d['cur.points'] : 'ECOIN');

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => Promise<{ needsRestart: boolean }>;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  cur: string;
};

const I18nContext = createContext<Ctx>({
  lang: 'en',
  setLang: async () => ({ needsRestart: false }),
  t: (key, vars) => fill(en[key], { cur: unit(en), ...vars }),
  cur: unit(en),
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(deviceLang);

  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY)
      .then((saved) => {
        if (saved && saved in DICTS) setLangState(saved as Lang);
      })
      .catch(() => undefined);
  }, []);

  const setLang = useCallback(async (l: Lang) => {
    setLangState(l);
    await AsyncStorage.setItem(STORE_KEY, l).catch(() => undefined);
    // Arabic reads right to left; React Native applies a direction change on the next launch.
    const rtl = l === 'ar';
    const needsRestart = I18nManager.isRTL !== rtl;
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
    return { needsRestart };
  }, []);

  const value = useMemo<Ctx>(() => {
    const d = DICTS[lang];
    const cur = unit(d);
    return { lang, setLang, cur, t: (key, vars) => fill(d[key] ?? en[key], { cur, ...vars }) };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export type { Key };
