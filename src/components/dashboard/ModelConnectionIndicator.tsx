"use client"

import { Plug } from "lucide-react"
import { useOllamaStatus } from "@/hooks/use-ollama-status"

export function ModelConnectionIndicator({ compact = false }: { compact?: boolean }) {
  const { health, checking } = useOllamaStatus()
  const online = health?.ok === true
  const label = checking ? "Checking local AI" : online ? "Local AI connected" : "Local AI offline"
  return (
    <span
      className="inline-flex h-9 items-center gap-2 rounded-full px-2 text-[12px] leading-4 font-medium text-foreground-secondary"
      role="status"
      aria-label={label}
      title={online ? label : "Start Ollama with ollama serve"}
    >
      <Plug className="size-4" strokeWidth={1.75} aria-hidden />
      <span className={online ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-destructive"} aria-hidden />
      {compact ? <span className="hidden xl:inline">{label}</span> : label}
    </span>
  )
}
