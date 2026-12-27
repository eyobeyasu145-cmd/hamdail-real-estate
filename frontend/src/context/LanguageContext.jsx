import { createContext, useContext, useEffect, useState } from "react";
import en from "../locales/en.json";
import am from "../locales/am.json";
import om from "../locales/om.json";

const LanguageContext = createContext(null);
const storageKey = "hamdail-language";
const ALLOWED_LANGUAGES = ["en", "am", "om"];
const SUPPORTED_LANGUAGES = new Set(ALLOWED_LANGUAGES);
const RESOURCES = { en, am, om };

function getInitialLanguage() {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (typeof saved === "string" && SUPPORTED_LANGUAGES.has(saved)) {
      return saved;
    }
    if (saved !== null) {
      window.localStorage.setItem(storageKey, "en");
    }
    const browserLang = String(window.navigator?.language || "")
      .slice(0, 2)
      .toLowerCase();
    if (SUPPORTED_LANGUAGES.has(browserLang)) {
      return browserLang;
    }
  } catch {
    // Ignore storage access errors in private browsing modes.
  }
  return "en";
}

function resolveKey(dict, key) {
  if (!dict || typeof dict !== "object" || typeof key !== "string" || !key) {
    return undefined;
  }
  return key
    .split(".")
    .reduce((acc, part) => (acc && typeof acc === "object" ? acc[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    const safeLang = SUPPORTED_LANGUAGES.has(language) ? language : "en";
    try {
      window.localStorage.setItem(storageKey, safeLang);
    } catch {
      // Ignore storage write failures.
    }
    document.documentElement.lang = safeLang;
  }, [language]);

  const setLanguageWithStorage = (nextLanguage) => {
    const safeLang =
      typeof nextLanguage === "string" && SUPPORTED_LANGUAGES.has(nextLanguage)
        ? nextLanguage
        : "en";
    setLanguage(safeLang);
  };

  const t = (key, fallback) => {
    try {
      if (typeof key !== "string" || !key) {
        return typeof fallback === "string" ? fallback : "";
      }
      const activeDict = RESOURCES[language] || RESOURCES.en;
      const value = resolveKey(activeDict, key) ?? resolveKey(RESOURCES.en, key);
      if (typeof value === "string") return value;
      return typeof fallback === "string" ? fallback : key;
    } catch {
      return typeof fallback === "string" ? fallback : String(key ?? "");
    }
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
