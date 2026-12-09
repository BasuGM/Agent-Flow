"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { History, House, Monitor, Moon, Network, Settings, SunMedium } from "lucide-react"
import { NavigationItem } from "@/components/layout/NavigationItem"
import { ModelConnectionIndicator } from "@/components/dashboard/ModelConnectionIndicator"
import { SearchInput } from "@/components/ui/states"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ThemePreference } from "@/lib/schemas/workflow"
import { useSettingsStore } from "@/stores/settings-store"
import { useWorkflowStore } from "@/stores/workflow-store"

export function AppHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const workflows = useWorkflowStore((state) => state.workflows)
  const createWorkflow = useWorkflowStore((state) => state.createWorkflow)
  const theme = useSettingsStore((state) => state.settings.theme)
  const workspaceName = useSettingsStore((state) => state.settings.workspaceName)
  const updateSettings = useSettingsStore((state) => state.update)
  const [query, setQuery] = useState("")

  async function openStudio() {
    const latest = [...workflows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    if (latest) {
      router.push(`/studio/${latest.id}`)
      return
    }
    const created = await createWorkflow()
    router.push(`/studio/${created.id}`)
  }

  return (
    <header className="z-40 flex h-14 items-center gap-2 border-b border-border bg-surface px-3 sm:gap-4 sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <LogoMark />
        <span className="hidden text-[16px] leading-6 font-semibold tracking-[-0.015em] sm:inline">AgentFlow</span>
      </div>
      <div className="hidden w-[220px] lg:block">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search workflows"
          label="Search workflows"
          onSubmit={() => router.push(query.trim() ? `/?q=${encodeURIComponent(query.trim())}` : "/")}
        />
      </div>
      <nav className="mx-auto flex items-stretch" aria-label="Primary">
        <NavigationItem href="/" label="Home" icon={House} active={pathname === "/"} />
        <NavigationItem label="Studio" icon={Network} active={pathname.startsWith("/studio")} onClick={() => void openStudio()} />
        <NavigationItem href="/history" label="History" icon={History} active={pathname.startsWith("/history")} />
        <NavigationItem href="/settings" label="Settings" icon={Settings} active={pathname.startsWith("/settings")} />
      </nav>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <ModelConnectionIndicator compact />
        <DropdownMenu>
          <DropdownMenuTrigger
            data-testid="theme-toggle"
            aria-label={`Theme: ${theme}`}
            render={<Button variant="ghost" size="icon" />}
          >
            {theme === "dark" ? (
              <Moon className="size-5" strokeWidth={1.75} />
            ) : theme === "system" ? (
              <Monitor className="size-5" strokeWidth={1.75} />
            ) : (
              <SunMedium className="size-5" strokeWidth={1.75} />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-36 border border-border bg-surface shadow-[var(--elevation-3)]">
            <ThemeChoice value="light" current={theme} onSelect={(value) => updateSettings({ theme: value })} />
            <ThemeChoice value="dark" current={theme} onSelect={(value) => updateSettings({ theme: value })} />
            <ThemeChoice value="system" current={theme} onSelect={(value) => updateSettings({ theme: value })} />
          </DropdownMenuContent>
        </DropdownMenu>
        <span
          className="grid size-9 place-items-center rounded-full bg-primary-subtle text-[12px] font-semibold text-primary"
          aria-label={workspaceName}
          title={workspaceName}
        >
          {workspaceName.slice(0, 1).toUpperCase()}
        </span>
      </div>
    </header>
  )
}

function ThemeChoice({
  value,
  current,
  onSelect,
}: {
  value: ThemePreference
  current: ThemePreference
  onSelect: (value: ThemePreference) => void
}) {
  const label = value.charAt(0).toUpperCase() + value.slice(1)
  return (
    <DropdownMenuItem data-testid={`theme-${value}`} onClick={() => onSelect(value)}>
      {label}
      {current === value ? " · Active" : ""}
    </DropdownMenuItem>
  )
}

function LogoMark() {
  return (
    <span className="grid size-8 place-items-center rounded-full bg-primary text-foreground-inverse" aria-hidden>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <circle cx="4" cy="9" r="1.7" fill="currentColor" />
        <circle cx="9" cy="4" r="1.7" fill="currentColor" />
        <circle cx="14" cy="9" r="1.7" fill="currentColor" />
        <path d="M4 9 9 4l5 5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </span>
  )
}
