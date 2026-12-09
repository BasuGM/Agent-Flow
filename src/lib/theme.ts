import type { ThemePreference } from "@/lib/schemas/workflow"

export const THEME_STORAGE_KEY = "agentflow-theme"

export function resolveDark(theme: ThemePreference): boolean {
  if (theme === "dark") return true
  if (theme === "light") return false
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function applyTheme(theme: ThemePreference) {
  const dark = resolveDark(theme)
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
  localStorage.setItem(THEME_STORAGE_KEY, theme)
}

export function readStoredTheme(): ThemePreference {
  const stored = localStorage.getItem(THEME_STORAGE_KEY)
  if (stored === "dark" || stored === "light" || stored === "system") return stored
  return "light"
}
