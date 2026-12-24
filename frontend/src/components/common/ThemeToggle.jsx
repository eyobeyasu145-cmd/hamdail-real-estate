import { HiMoon, HiSun } from "react-icons/hi2";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";

export default function ThemeToggle({ className = "btn-outline-light" }) {
  const { theme, toggleTheme } = useTheme();
  const { language } = useLanguage();
  const isDark = theme === "dark";
  const nextTheme = isDark ? "light" : "dark";
  const Icon = isDark ? HiSun : HiMoon;
  const ariaLabel =
    language === "am"
      ? nextTheme === "dark"
        ? "ወደ ጨለማ ሁነታ ቀይር"
        : "ወደ ብርሃን ሁነታ ቀይር"
      : `Switch to ${nextTheme} mode`;

  return (
    <button
      type="button"
      className={`btn btn-sm d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 ${className}`.trim()}
      style={{ width: 34, height: 34, padding: 0 }}
      onClick={toggleTheme}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      title={ariaLabel}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}
