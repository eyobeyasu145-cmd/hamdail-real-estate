import { createContext, useContext, useEffect, useState } from "react";

const LanguageContext = createContext(null);
const storageKey = "hamdail-language";

function getInitialLanguage() {
  return window.localStorage.getItem(storageKey) === "am" ? "am" : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    window.localStorage.setItem(storageKey, language);
    document.documentElement.lang = language === "am" ? "am" : "en";
  }, [language]);

  const setLanguageWithStorage = (nextLanguage) => {
    setLanguage(nextLanguage === "am" ? "am" : "en");
  };

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage: setLanguageWithStorage }}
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
