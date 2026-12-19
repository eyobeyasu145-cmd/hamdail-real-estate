import { HiMoon, HiSun } from "react-icons/hi2";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const { language } = useLanguage();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? HiSun : HiMoon;

  return (
    <button
      type="button"
      className={`theme-toggle-button ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={language === "am" ? (nextTheme === "dark" ? "ወደ ጨለማ ሁነታ ቀይር" : "ወደ ብርሃን ሁነታ ቀይር") : `Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      title={language === "am" ? (nextTheme === "dark" ? "ጨለማ ሁነታ" : "ብርሃን ሁነታ") : `Switch to ${nextTheme} mode`}
    >
      <Icon aria-hidden="true" />
      <span>
        {language === "am"
          ? nextTheme === "dark" ? "ጨለማ ሁነታ" : "ብርሃን ሁነታ"
          : nextTheme === "dark" ? "Dark mode" : "Light mode"}
      </span>
    </button>
  );
}
