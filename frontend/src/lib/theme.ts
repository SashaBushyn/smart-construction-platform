export type ThemePreference = "light" | "dark" | "system";

const THEME_KEY = "app.theme";

export function getThemePreference(): ThemePreference {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function applyThemePreference(theme: ThemePreference) {
  const root = document.documentElement;
  if (theme === "system") {
    root.removeAttribute("data-theme");
    root.style.colorScheme = "light dark";
    return;
  }
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

export function saveThemePreference(theme: ThemePreference) {
  localStorage.setItem(THEME_KEY, theme);
  applyThemePreference(theme);
}
