"use client"

import { useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Copy, Download, History, Pencil, Play, Trash2, Workflow } from "lucide-react"
import { MetricCard, QuickLink, SectionCard, WorkspaceCard } from "@/components/dashboard/cards"
import { ModelConnectionIndicator } from "@/components/dashboard/ModelConnectionIndicator"
import { PageContainer } from "@/components/layout/PageContainer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmationDialog, EmptyState, SearchInput, StatusLabel, type StatusName } from "@/components/ui/states"
import { useOllamaStatus } from "@/hooks/use-ollama-status"
import { average, formatDateTime, formatDuration } from "@/lib/format"
import { parseImport, type WorkflowDocument } from "@/lib/schemas/workflow"
import { templates, instantiateTemplate } from "@/lib/templates"
import { duplicateWorkflow } from "@/lib/workflow-factory"
import { useExecutionStore } from "@/stores/execution-store"
import { useSettingsStore } from "@/stores/settings-store"
import { useWorkflowStore } from "@/stores/workflow-store"
import { saveSettings } from "@/lib/storage/db"
import { saveExecution } from "@/lib/storage/db"

export function HomeDashboard() {
  const router = useRouter()
  const params = useSearchParams()
  const query = params.get("q") ?? ""
  const [filter, setFilter] = useState<"all" | "templates" | "custom">("all")
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const workflows = useWorkflowStore((state) => state.workflows)
  const hydrated = useWorkflowStore((state) => state.hydrated)
  const storageError = useWorkflowStore((state) => state.storageError)
  const createWorkflow = useWorkflowStore((state) => state.createWorkflow)
  const updateWorkflow = useWorkflowStore((state) => state.updateWorkflow)
  const deleteWorkflow = useWorkflowStore((state) => state.deleteWorkflow)
  const upsertMany = useWorkflowStore((state) => state.upsertMany)
  const executions = useExecutionStore((state) => state.executions)
  const settings = useSettingsStore((state) => state.settings)
  const updateSettings = useSettingsStore((state) => state.update)
  const { health } = useOllamaStatus()

  const visible = useMemo(() => {
    return workflows.filter((workflow) => {
      const matchesQuery = workflow.name.toLowerCase().includes(query.toLowerCase())
      const matchesFilter =
        filter === "all" || (filter === "templates" ? Boolean(workflow.templateId) : !workflow.templateId)
      return matchesQuery && matchesFilter
    })
  }, [filter, query, workflows])

  const successes = executions.filter((item) => item.status === "completed")
  const failures = executions.filter((item) => item.status === "failed")
  const durations = executions.flatMap((item) => (item.durationMs ? [item.durationMs] : []))
  const activeModel = health?.models[0]?.name ?? settings.defaultModel

  async function openBlank() {
    const workflow = await createWorkflow()
    router.push(`/studio/${workflow.id}`)
  }

  async function openTemplate(template: (typeof templates)[number]) {
    const workflow = await createWorkflow(instantiateTemplate(template))
    router.push(`/studio/${workflow.id}`)
  }

  async function onImport(file: File) {
    try {
      const parsed = parseImport(JSON.parse(await file.text()))
      if (!parsed.ok) {
        setImportError(parsed.message)
        return
      }
      await upsertMany(parsed.workflows)
      for (const execution of parsed.executions) await saveExecution(execution)
      if (parsed.settings) {
        await saveSettings(parsed.settings)
        updateSettings(parsed.settings)
      }
      if (parsed.executions.length) await useExecutionStore.getState().hydrate()
      setImportError(null)
    } catch {
      setImportError("Choose a JSON file exported from AgentFlow.")
    }
  }

  return (
    <PageContainer>
      <div className="af-home-grid grid items-start gap-6 md:grid-cols-[224px_minmax(0,1fr)]">
        <aside className="hidden flex-col gap-4 md:flex">
          <WorkspaceCard
            name={settings.workspaceName}
            online={health?.ok === true}
            model={activeModel}
            workflows={workflows.length}
            executions={executions.length}
          />
          <SectionCard title="Navigate">
            <div className="flex flex-col">
              <QuickLink href="/history" label="Execution history" />
              <QuickLink href="/settings" label="Settings" />
            </div>
          </SectionCard>
        </aside>
        <div className="md:hidden">
          <WorkspaceCard
            compact
            name={settings.workspaceName}
            online={health?.ok === true}
            model={activeModel}
            workflows={workflows.length}
            executions={executions.length}
          />
        </div>
        <div className="flex flex-col gap-4">
          <SectionCard
            featured
            title="Build a local workflow"
            description="Connect a few nodes and run them in demo mode, or call a model on this machine."
            action={
              <Button type="button" data-testid="create-workflow" onClick={() => void openBlank()}>
                Create workflow
              </Button>
            }
          >
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => document.getElementById("import-workflows")?.click()}>
                Import
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => download("agentflow-export.json", exportBundle(workflows, executions, settings))}
              >
                <Download className="size-4" strokeWidth={1.75} />
                Export
              </Button>
              <input
                id="import-workflows"
                type="file"
                accept="application/json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void onImport(file)
                  event.target.value = ""
                }}
              />
            </div>
            {importError ? <p className="mt-3 text-[13px] text-destructive">{importError}</p> : null}
            {storageError ? <p className="mt-3 text-[13px] text-destructive">{storageError}</p> : null}
          </SectionCard>
          <SectionCard
            title="Workflows"
            description={hydrated ? `${visible.length} shown` : "Loading local workflows"}
            action={
              <div className="flex items-center gap-2">
                <div className="w-40">
                  <SearchInput
                    value={query}
                    onChange={(value) => router.replace(value ? `/?q=${encodeURIComponent(value)}` : "/")}
                    placeholder="Filter"
                    label="Filter workflows"
                  />
                </div>
                <select
                  aria-label="Filter by source"
                  className="h-9 rounded-sm border border-input bg-surface px-2 text-[13px]"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as typeof filter)}
                >
                  <option value="all">All</option>
                  <option value="templates">From templates</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            }
          >
            {visible.length === 0 ? (
              <EmptyState
                icon={Workflow}
                title={workflows.length === 0 ? "No workflows yet" : "No matching workflows"}
                description="Create a blank workflow or start from a template. Everything stays in this browser."
                action={
                  <Button type="button" onClick={() => void openBlank()}>
                    Create workflow
                  </Button>
                }
              />
            ) : (
              <ul className="flex flex-col">
                {visible.map((workflow) => (
                  <li key={workflow.id} className="flex min-h-[72px] items-center gap-2 border-t border-divider py-3 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      {renameId === workflow.id ? (
                        <Input
                          value={renameValue}
                          aria-label="Rename workflow"
                          onChange={(event) => setRenameValue(event.target.value)}
                          onBlur={() => {
                            updateWorkflow(workflow.id, (current) => ({ ...current, name: renameValue.trim() || current.name }), {
                              checkpoint: false,
                            })
                            setRenameId(null)
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") event.currentTarget.blur()
                          }}
                        />
                      ) : (
                        <button type="button" className="w-full text-left" onClick={() => router.push(`/studio/${workflow.id}`)}>
                          <span className="block truncate text-[14px] leading-5 font-semibold">{workflow.name}</span>
                          <span className="block text-[12px] leading-4 text-foreground-secondary">
                            Edited {formatDateTime(workflow.updatedAt)} · {workflow.nodes.length} nodes
                          </span>
                        </button>
                      )}
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Rename ${workflow.name}`} onClick={() => { setRenameId(workflow.id); setRenameValue(workflow.name) }}>
                      <Pencil className="size-4" strokeWidth={1.75} />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Duplicate ${workflow.name}`} onClick={() => void createWorkflow(duplicateWorkflow(workflow))}>
                      <Copy className="size-4" strokeWidth={1.75} />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Export ${workflow.name}`} onClick={() => download(`${workflow.name}.json`, workflow)}>
                      <Download className="size-4" strokeWidth={1.75} />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${workflow.name}`} onClick={() => setDeleteId(workflow.id)}>
                      <Trash2 className="size-4" strokeWidth={1.75} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
          <SectionCard title="Templates" description="Short prompts sized for a small local model.">
            <div className="grid gap-3 sm:grid-cols-2">
              {templates.map((template) => (
                <button
                  key={template.templateId}
                  type="button"
                  data-testid={`template-${template.templateId}`}
                  onClick={() => void openTemplate(template)}
                  className="rounded-md border border-border p-3 text-left hover:bg-surface-hover"
                >
                  <span className="block text-[14px] leading-5 font-semibold">{template.name}</span>
                  <span className="mt-1 block text-[12px] leading-4 text-foreground-secondary">
                    {template.nodes.length} nodes
                  </span>
                </button>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Recent activity">
            {executions.length === 0 ? (
              <EmptyState icon={History} title="No runs yet" description="Demo mode can complete a template without installing Ollama." />
            ) : (
              <ul>
                {executions.slice(0, 5).map((execution) => (
                  <li key={execution.id} className="flex items-center justify-between gap-3 border-t border-divider py-3 first:border-t-0">
                    <div>
                      <p className="text-[14px] leading-5 font-medium">{execution.workflowName}</p>
                      <p className="text-[12px] leading-4 text-foreground-secondary">{formatDateTime(execution.startedAt)}</p>
                    </div>
                    <StatusLabel status={execution.status as StatusName} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
        <aside className="af-home-rail flex flex-col gap-4 md:col-span-2">
          <SectionCard title="Execution insights">
            <div className="grid grid-cols-2 gap-3">
              <MetricCard label="Successful runs" value={String(successes.length)} />
              <MetricCard label="Failed runs" value={String(failures.length)} />
            </div>
            <div className="mt-3">
              <MetricCard label="Average duration" value={formatDuration(average(durations))} detail="Across saved runs" />
            </div>
          </SectionCard>
          <SectionCard title="Local AI" action={<ModelConnectionIndicator />}>
            <p className="text-[13px] leading-[18px] text-foreground-secondary">
              {health?.ok
                ? `${health.models.length} model${health.models.length === 1 ? "" : "s"} installed`
                : "Ollama is offline. Demo mode still runs every template."}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {(health?.models ?? []).slice(0, 4).map((model) => (
                <li key={model.name} className="text-[13px] leading-[18px]">
                  {model.name}
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <MetricCard label="API spending" value="₹0" detail="Inference stays on this computer" />
            </div>
          </SectionCard>
          <SectionCard title="Getting started">
            <ol className="flex flex-col gap-2 text-[13px] leading-[18px] text-foreground-secondary">
              <li>1. Create a workflow or open a template.</li>
              <li>2. Press Run demo to see the path execute.</li>
              <li>3. Install Ollama and pull qwen3:0.6b for local runs.</li>
            </ol>
            <Button type="button" className="mt-4" variant="secondary" onClick={() => void openTemplate(templates[0])}>
              <Play className="size-4" strokeWidth={1.75} />
              Try summarizer
            </Button>
          </SectionCard>
        </aside>
      </div>
      <ConfirmationDialog
        open={Boolean(deleteId)}
        title="Delete workflow?"
        description="This removes the workflow from this browser. Execution history is kept."
        confirmLabel="Delete"
        destructive
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
        onConfirm={() => {
          if (deleteId) void deleteWorkflow(deleteId)
          setDeleteId(null)
        }}
      />
    </PageContainer>
  )
}

function exportBundle(
  workflows: WorkflowDocument[],
  executions: ReturnType<typeof useExecutionStore.getState>["executions"],
  settings: ReturnType<typeof useSettingsStore.getState>["settings"],
) {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    workflows,
    executions,
    settings,
  }
}

function download(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
