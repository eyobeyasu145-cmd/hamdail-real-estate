import { createContext, useContext, useEffect, useState } from "react";
import en from "../locales/en.json";
import am from "../locales/am.json";
import om from "../locales/om.json";

const LanguageContext = createContext(null);
const storageKey = "hamdail-language";
const SUPPORTED_LANGUAGES = new Set(["en", "am", "om"]);
const RESOURCES = { en, am, om };

function getInitialLanguage() {
  const saved = window.localStorage.getItem(storageKey);
  if (saved && SUPPORTED_LANGUAGES.has(saved)) return saved;
  const browserLang = (window.navigator?.language || "").slice(0, 2).toLowerCase();
  if (SUPPORTED_LANGUAGES.has(browserLang)) return browserLang;
  return "en";
}

function resolveKey(dict, key) {
  return key.split(".").reduce((acc, part) => (acc && typeof acc === "object" ? acc[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    window.localStorage.setItem(storageKey, language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguageWithStorage = (nextLanguage) => {
    setLanguage(SUPPORTED_LANGUAGES.has(nextLanguage) ? nextLanguage : "en");
  };

  const t = (key, fallback) => {
    const value = resolveKey(RESOURCES[language], key) ?? resolveKey(RESOURCES.en, key);
    return typeof value === "string" ? value : fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage: setLanguageWithStorage, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider.");
  }
  return context;
}

export function useTranslation() {
  return useLanguage();
}
