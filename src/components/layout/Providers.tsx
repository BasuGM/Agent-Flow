"use client"

import { useEffect, useLayoutEffect } from "react"
import { applyTheme, readStoredTheme } from "@/lib/theme"
import { useExecutionStore } from "@/stores/execution-store"
import { useSettingsStore } from "@/stores/settings-store"
import { useWorkflowStore } from "@/stores/workflow-store"

export function Providers({ children }: { children: React.ReactNode }) {
  const hydrateWorkflows = useWorkflowStore((state) => state.hydrate)
  const hydrateSettings = useSettingsStore((state) => state.hydrate)
  const hydrateExecutions = useExecutionStore((state) => state.hydrate)

  useLayoutEffect(() => {
    applyTheme(readStoredTheme())
  }, [])

  useEffect(() => {
    void hydrateSettings()
    void hydrateWorkflows()
    void hydrateExecutions()
  }, [hydrateExecutions, hydrateSettings, hydrateWorkflows])

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => {
      if (useSettingsStore.getState().settings.theme === "system") applyTheme("system")
    }
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  return children
}
