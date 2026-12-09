"use client"

import { create } from "zustand"
import { applyTheme, readStoredTheme } from "@/lib/theme"
import { defaultSettings, type AppSettings } from "@/lib/schemas/workflow"
import { readSettings, saveSettings } from "@/lib/storage/db"

interface SettingsState {
  settings: AppSettings
  hydrated: boolean
  hydrate: () => Promise<void>
  update: (partial: Partial<Omit<AppSettings, "id">>) => void
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: defaultSettings,
  hydrated: false,
  hydrate: async () => {
    const settings = await readSettings()
    const stored = readStoredTheme()
    if (stored !== settings.theme) {
      settings.theme = stored
      await saveSettings(settings)
    }
    applyTheme(settings.theme)
    set({ settings, hydrated: true })
  },
  update: (partial) => {
    const settings = { ...get().settings, ...partial, id: "app" as const }
    if (partial.theme) applyTheme(partial.theme)
    set({ settings })
    void saveSettings(settings)
  },
}))
