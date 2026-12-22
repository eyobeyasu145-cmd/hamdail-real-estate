import { HiMoon, HiSun } from "react-icons/hi2";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";

export default function ThemeToggle({ className = "btn-outline-light", compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const { language } = useLanguage();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? HiSun : HiMoon;
  const label = language === "am"
    ? nextTheme === "dark" ? "ጨለማ" : "ብርሃን"
    : nextTheme === "dark" ? "Dark" : "Light";
  const ariaLabel = language === "am"
    ? nextTheme === "dark" ? "ወደ ጨለማ ሁነታ ቀይር" : "ወደ ብርሃን ሁነታ ቀይር"
    : `Switch to ${nextTheme} mode`;

  return (
    <button
      type="button"
      className={`btn btn-sm d-inline-flex align-items-center justify-content-center gap-2 text-nowrap ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={ariaLabel}
      aria-pressed={theme === "dark"}
      title={ariaLabel}
    >
      <Icon aria-hidden="true" />
      {!compact && <span>{label}</span>}
    </button>
  );
}
