import { useState } from "react";
import {
  getThemePreference,
  saveThemePreference,
  type ThemePreference,
} from "../lib/theme";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
];

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemePreference>(getThemePreference);

  function selectTheme(value: ThemePreference) {
    setTheme(value);
    saveThemePreference(value);
  }

  return (
    <div className="theme-switcher" role="group" aria-label="Color theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={theme === option.value ? "active" : ""}
          aria-pressed={theme === option.value}
          onClick={() => selectTheme(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
