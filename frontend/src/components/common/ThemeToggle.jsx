import { HiMoon, HiSun } from "react-icons/hi2";
import { useTheme } from "../../context/ThemeContext";
import { useTranslation } from "../../context/LanguageContext";

export default function ThemeToggle({ className = "btn-outline-light" }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const isDark = theme === "dark";
  const Icon = isDark ? HiSun : HiMoon;
  const ariaLabel = isDark ? t("theme.toLight") : t("theme.toDark");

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
