"use client"

import { useEffect, useState } from "react"
import { fetchOllamaHealth, type OllamaHealth } from "@/lib/ollama/client"

export function useOllamaStatus() {
  const [health, setHealth] = useState<OllamaHealth | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (document.hidden) return
      try {
        const next = await fetchOllamaHealth()
        if (!cancelled) setHealth(next)
      } catch {
        if (!cancelled) {
          setHealth({
            ok: false,
            models: [],
            error: {
              code: "unavailable",
              message: "Ollama is not running.",
              hint: "Start it with ollama serve.",
            },
          })
        }
      } finally {
        if (!cancelled) setChecking(false)
      }
    }
    void load()
    const timer = window.setInterval(() => void load(), 15000)
    const onVisibility = () => {
      if (!document.hidden) void load()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return { health, checking }
}
