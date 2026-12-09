"use client"

import { useState } from "react"
import { PageContainer } from "@/components/layout/PageContainer"
import { SectionCard } from "@/components/dashboard/cards"
import { ModelConnectionIndicator } from "@/components/dashboard/ModelConnectionIndicator"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmationDialog, ErrorState } from "@/components/ui/states"
import { useOllamaStatus } from "@/hooks/use-ollama-status"
import { formatBytes } from "@/lib/format"
import { KNOWN_MODELS } from "@/lib/node-catalog"
import { parseImport, type RunMode, type ThemePreference } from "@/lib/schemas/workflow"
import { saveExecution, saveSettings } from "@/lib/storage/db"
import { clearExecutionHistory, useExecutionStore } from "@/stores/execution-store"
import { useSettingsStore } from "@/stores/settings-store"
import { useWorkflowStore } from "@/stores/workflow-store"

const selectClass =
  "h-10 w-full rounded-sm border border-input bg-surface px-3 text-[14px] leading-5 outline-none focus-visible:outline-2 focus-visible:outline-ring"

export function SettingsPage() {
  const settings = useSettingsStore((state) => state.settings)
  const settingsReady = useSettingsStore((state) => state.hydrated)
  const update = useSettingsStore((state) => state.update)
  const workflows = useWorkflowStore((state) => state.workflows)
  const executions = useExecutionStore((state) => state.executions)
  const upsertMany = useWorkflowStore((state) => state.upsertMany)
  const { health } = useOllamaStatus()
  const [confirmClear, setConfirmClear] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const installed = new Set((health?.models ?? []).map((model) => model.name))
  const modelOptions = [...new Set([...KNOWN_MODELS.map((model) => model.id), ...installed, settings.defaultModel])]

  async function onImport(file: File) {
    try {
      const parsed = parseImport(JSON.parse(await file.text()))
      if (!parsed.ok) {
        setMessage(parsed.message)
        return
      }
      await upsertMany(parsed.workflows)
      for (const execution of parsed.executions) await saveExecution(execution)
      if (parsed.settings) {
        await saveSettings(parsed.settings)
        update(parsed.settings)
      }
      if (parsed.executions.length) await useExecutionStore.getState().hydrate()
      setMessage("Import saved on this browser.")
    } catch {
      setMessage("Choose a JSON file exported from AgentFlow.")
    }
  }

  function exportData() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            schemaVersion: 1,
            exportedAt: new Date().toISOString(),
            workflows,
            executions,
            settings,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "agentflow-data.json"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <PageContainer>
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
        <SectionCard title="Workspace" description="This name is only stored on this computer.">
          <label className="flex flex-col gap-1.5 text-[12px] font-medium tracking-[0.01em]">
            Workspace name
            <Input value={settings.workspaceName} onChange={(event) => update({ workspaceName: event.target.value || "My Workspace" })} />
          </label>
        </SectionCard>
        <SectionCard title="Ollama" description="AgentFlow talks to Ollama at 127.0.0.1:11434." action={<ModelConnectionIndicator />}>
          {health?.ok ? (
            <ul className="flex flex-col gap-2">
              {health.models.map((model) => (
                <li key={model.name} className="flex items-center justify-between text-[14px]">
                  <span>{model.name}</span>
                  <span className="text-[12px] text-foreground-muted tabular">{formatBytes(model.size)}</span>
                </li>
              ))}
              {health.models.length === 0 ? <li className="text-[13px] text-foreground-secondary">No models installed yet.</li> : null}
            </ul>
          ) : (
            <ErrorState
              title="Ollama is not running"
              message="Start it with ollama serve, then pull the default model with ollama pull qwen3:0.6b."
            />
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[12px] font-medium tracking-[0.01em]">
              Default model
              <select className={selectClass} value={settings.defaultModel} onChange={(event) => update({ defaultModel: event.target.value })}>
                {modelOptions.map((model) => (
                  <option key={model} value={model}>
                    {model}
                    {installed.has(model) ? "" : " (not installed)"}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium tracking-[0.01em]">
              Temperature
              <Input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={settings.temperature}
                onChange={(event) => update({ temperature: numberIn(event.target.value, 0, 2, settings.temperature) })}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium tracking-[0.01em]">
              Context length
              <Input
                type="number"
                min={256}
                max={8192}
                step={256}
                value={settings.contextLength}
                onChange={(event) => update({ contextLength: numberIn(event.target.value, 256, 8192, settings.contextLength) })}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium tracking-[0.01em]">
              Maximum output tokens
              <Input
                type="number"
                min={16}
                max={4096}
                step={16}
                value={settings.maxOutputTokens}
                onChange={(event) => update({ maxOutputTokens: numberIn(event.target.value, 16, 4096, settings.maxOutputTokens) })}
              />
            </label>
          </div>
          <p className="mt-3 text-[12px] leading-4 text-foreground-muted">
            Known models: {KNOWN_MODELS.map((model) => model.label).join(", ")}. Thinking mode is sent as disabled.
          </p>
        </SectionCard>
        <SectionCard title="Appearance and runs">
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-[12px] font-medium tracking-[0.01em]">Theme</legend>
              <div className="flex flex-col gap-2">
                {(["light", "dark", "system"] as ThemePreference[]).map((theme) => (
                  <label key={theme} className="flex items-center gap-2 text-[14px]">
                    <input
                      type="radio"
                      name="theme"
                      disabled={!settingsReady}
                      checked={settingsReady && settings.theme === theme}
                      onChange={() => update({ theme })}
                    />
                    {theme[0].toUpperCase() + theme.slice(1)}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-[12px] font-medium tracking-[0.01em]">Default run mode</legend>
              <div className="flex flex-col gap-2">
                {(["demo", "local"] as RunMode[]).map((mode) => (
                  <label key={mode} className="flex items-center gap-2 text-[14px]">
                    <input
                      type="radio"
                      name="run-mode"
                      disabled={!settingsReady}
                      checked={settingsReady && settings.runMode === mode}
                      onChange={() => update({ runMode: mode })}
                    />
                    {mode === "demo" ? "Demo" : "Local"}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </SectionCard>
        <SectionCard title="Data" description="Import and export stay on this machine.">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={exportData}>
              Export data
            </Button>
            <Button type="button" variant="secondary" onClick={() => document.getElementById("import-data")?.click()}>
              Import data
            </Button>
            <Button type="button" variant="destructive" onClick={() => setConfirmClear(true)}>
              Clear history
            </Button>
            <input
              id="import-data"
              className="sr-only"
              type="file"
              accept="application/json"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void onImport(file)
                event.target.value = ""
              }}
            />
          </div>
          {message ? <p className="mt-3 text-[13px] text-foreground-secondary">{message}</p> : null}
        </SectionCard>
      </div>
      <ConfirmationDialog
        open={confirmClear}
        title="Clear execution history?"
        description="Workflows and settings stay. Saved runs are removed from this browser."
        confirmLabel="Clear history"
        destructive
        onOpenChange={setConfirmClear}
        onConfirm={() => {
          void clearExecutionHistory()
          setConfirmClear(false)
        }}
      />
    </PageContainer>
  )
}

function numberIn(value: string, min: number, max: number, fallback: number): number {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}
