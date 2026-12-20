import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { FileLanguage, Language, LocalizedText } from '../data/types';

const LANG_KEY = 'sloth_music_lang_v1';

interface I18nContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  t: (zh: string, en: string) => string;
  pickText: (obj?: LocalizedText) => { text: string; fallbackBadge: string | null };
  formatFileLanguage: (fl: FileLanguage) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang(lang === 'zh' ? 'en' : 'zh');
  }, [lang, setLang]);

  const t = useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang]);

  // PRD Sec 06: Missing translation displays available text + "仅有中文" / "English only" tag
  const pickText = useCallback(
    (obj?: LocalizedText): { text: string; fallbackBadge: string | null } => {
      if (!obj) return { text: '', fallbackBadge: null };
      if (lang === 'zh') {
        if (obj.zh && obj.zh.trim()) return { text: obj.zh, fallbackBadge: null };
        if (obj.en && obj.en.trim()) return { text: obj.en, fallbackBadge: '仅有英文' };
        return { text: '', fallbackBadge: null };
      }
      if (obj.en && obj.en.trim()) return { text: obj.en, fallbackBadge: null };
      if (obj.zh && obj.zh.trim()) return { text: obj.zh, fallbackBadge: 'Chinese only' };
      return { text: '', fallbackBadge: null };
    },
    [lang],
  );

  const formatFileLanguage = useCallback(
    (fl: FileLanguage) => {
      if (fl === 'bilingual') return lang === 'zh' ? '中英混排' : 'Bilingual (ZH/EN)';
      if (fl === 'en') return lang === 'zh' ? '英文版' : 'English';
      return lang === 'zh' ? '中文版' : 'Chinese';
    },
    [lang],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ lang, setLang, toggleLang, t, pickText, formatFileLanguage }),
    [lang, setLang, toggleLang, t, pickText, formatFileLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
