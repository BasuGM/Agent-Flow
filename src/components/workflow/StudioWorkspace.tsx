"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { PanelLeft, PanelRight, Square } from "lucide-react"
import { NodeInspector } from "@/components/inspector/NodeInspector"
import { NodeLibrary } from "@/components/workflow/NodeLibrary"
import { StudioCanvas } from "@/components/workflow/StudioCanvas"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ErrorState, LoadingState } from "@/components/ui/states"
import { canConnect, validateWorkflow } from "@/engine/validator"
import { useOllamaStatus } from "@/hooks/use-ollama-status"
import { startWorkflowRun, stopWorkflowRun } from "@/lib/run-workflow"
import type { NodeType, RunMode } from "@/lib/schemas/workflow"
import { createWorkflowNode } from "@/lib/workflow-factory"
import { useExecutionStore } from "@/stores/execution-store"
import { useSettingsStore } from "@/stores/settings-store"
import { useWorkflowStore } from "@/stores/workflow-store"

export function StudioWorkspace() {
  const params = useParams<{ id: string }>()
  const workflowId = params.id
  const hydrated = useWorkflowStore((state) => state.hydrated)
  const workflow = useWorkflowStore((state) => state.workflows.find((item) => item.id === workflowId))
  const updateWorkflow = useWorkflowStore((state) => state.updateWorkflow)
  const checkpoint = useWorkflowStore((state) => state.checkpoint)
  const undo = useWorkflowStore((state) => state.undo)
  const redo = useWorkflowStore((state) => state.redo)
  const flush = useWorkflowStore((state) => state.flush)
  const saveState = useWorkflowStore((state) => state.saveState[workflowId] ?? "saved")
  const settings = useSettingsStore((state) => state.settings)
  const live = useExecutionStore((state) => (state.live?.workflowId === workflowId ? state.live : null))
  const executions = useExecutionStore((state) => state.executions)
  const storedIssues = useExecutionStore((state) => state.issues)
  const setIssues = useExecutionStore((state) => state.setIssues)
  const { health, checking } = useOllamaStatus()
  const [modeOverride, setModeOverride] = useState<RunMode | null>(null)
  const mode = modeOverride ?? settings.runMode
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pending, setPending] = useState<{ nodeId: string; handle: string | null } | null>(null)
  const [libraryOpen, setLibraryOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [narrow, setNarrow] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1099px)")
    const apply = () => {
      setNarrow(media.matches)
      if (media.matches) setInspectorOpen(false)
    }
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  const graphIssues = useMemo(() => (workflow ? validateWorkflow(workflow) : []), [workflow])
  const models = useMemo(
    () =>
      workflow
        ? [...new Set(workflow.nodes.flatMap((node) => (node.data.type === "aiModel" ? [node.data.model] : [])))]
        : [],
    [workflow],
  )
  const missingModel = models.find((model) => !health?.models.some((item) => item.name === model))
  const localProblem = !workflow
    ? null
    : checking
      ? "Checking whether Ollama is available…"
      : !health?.ok
        ? "Ollama is not running. Start it with ollama serve."
        : missingModel
          ? `Model ${missingModel} is not installed. Run ollama pull ${missingModel}.`
          : null
  const issues = mode === "local" && graphIssues.length === 0 && localProblem && !checking ? [...graphIssues, { code: "connection" as const, message: localProblem }] : graphIssues
  const running = live?.status === "running"
  const latest = live ?? executions.find((item) => item.workflowId === workflowId)
  const selected = workflow?.nodes.find((node) => node.id === selectedId) ?? null

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        void flush(workflowId)
      } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault()
        void run()
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !typing) {
        event.preventDefault()
        if (event.shiftKey) redo(workflowId)
        else undo(workflowId)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  async function run() {
    if (!workflow || running || graphIssues.length > 0) return
    if (mode === "local" && localProblem) {
      setIssues([{ code: "connection", message: localProblem }])
      return
    }
    await flush(workflow.id)
    const latest = useWorkflowStore.getState().workflows.find((item) => item.id === workflow.id) ?? workflow
    void startWorkflowRun(latest, mode)
  }

  function addNode(type: NodeType, position?: { x: number; y: number }) {
    if (!workflow) return
    const count = workflow.nodes.length
    const node = createWorkflowNode(
      type,
      position ?? { x: 80 + (count % 3) * 300, y: 80 + Math.floor(count / 3) * 140 },
      settings,
    )
    updateWorkflow(workflow.id, (current) => ({ ...current, nodes: [...current.nodes, node] }))
    setSelectedId(node.id)
    if (narrow) setInspectorOpen(true)
  }

  function connect(connection: { source?: string | null; target?: string | null; sourceHandle?: string | null }) {
    if (!workflow || !connection.source || !connection.target) return
    const draft = {
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
    }
    if (!canConnect(workflow, draft)) return
    const sourceHandle =
      connection.sourceHandle === "true" || connection.sourceHandle === "false" ? connection.sourceHandle : null
    updateWorkflow(workflow.id, (current) => ({
      ...current,
      edges: [
        ...current.edges,
        { id: crypto.randomUUID(), source: draft.source, target: draft.target, sourceHandle },
      ],
    }))
    setPending(null)
    setIssues([])
  }

  function onHandle(nodeId: string, kind: "source" | "target", handle: string | null) {
    if (kind === "source") {
      setPending({ nodeId, handle })
      return
    }
    if (!pending) return
    connect({ source: pending.nodeId, target: nodeId, sourceHandle: pending.handle })
  }

  if (!hydrated) return <LoadingState label="Opening studio" />
  if (!workflow) {
    return (
      <div className="p-6">
        <ErrorState title="Workflow not found" message="It may have been deleted from this browser." />
        <Link href="/" className="mt-4 inline-flex text-[14px] font-semibold text-primary">
          Back to home
        </Link>
      </div>
    )
  }

  const modeSentence =
    mode === "demo"
      ? "This run will use simulated responses. They are not model output."
      : localProblem ??
        (models.length
          ? `This run will call ${models.join(", ")} on this machine.`
          : "This run will use local mode. This workflow has no AI node.")

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
        <Link href="/" className="hidden text-[13px] font-medium text-foreground-secondary hover:text-foreground sm:inline">
          Home
        </Link>
        <Input
          data-testid="workflow-name"
          aria-label="Workflow name"
          value={workflow.name}
          onFocus={() => checkpoint(workflow.id)}
          onChange={(event) =>
            updateWorkflow(workflow.id, (current) => ({ ...current, name: event.target.value || "Untitled workflow" }), {
              checkpoint: false,
            })
          }
          className="h-9 max-w-[240px] border-transparent bg-transparent font-semibold hover:border-input focus:bg-surface"
        />
        <span data-testid="save-status" className="hidden text-[12px] text-foreground-muted sm:inline">
          {saveState === "saving" ? "Saving…" : saveState === "unsaved" ? "Unsaved" : "Saved"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div role="radiogroup" aria-label="Execution mode" className="flex rounded-full border border-border p-0.5">
            {(["demo", "local"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                data-testid={`mode-${value}`}
                className={`h-7 rounded-full px-3 text-[12px] font-semibold ${mode === value ? "bg-primary text-foreground-inverse" : "text-foreground-secondary"}`}
                onClick={() => {
                  setModeOverride(value)
                  setIssues([])
                }}
              >
                {value === "demo" ? "Demo" : "Local"}
              </button>
            ))}
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Toggle node library" aria-pressed={libraryOpen} onClick={() => setLibraryOpen((open) => !open)}>
            <PanelLeft className="size-5" strokeWidth={1.75} />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Toggle inspector" aria-pressed={inspectorOpen} onClick={() => setInspectorOpen((open) => !open)}>
            <PanelRight className="size-5" strokeWidth={1.75} />
          </Button>
          <Button type="button" variant="secondary" onClick={() => void flush(workflow.id)}>
            Save
          </Button>
          {running ? (
            <Button type="button" variant="destructive" onClick={stopWorkflowRun}>
              <Square className="size-4" strokeWidth={1.75} />
              Stop
            </Button>
          ) : (
            <Button
              type="button"
              data-testid="run-workflow"
              disabled={graphIssues.length > 0 || (mode === "local" && Boolean(localProblem))}
              onClick={run}
            >
              {mode === "demo" ? "Run demo" : "Run local"}
            </Button>
          )}
        </div>
      </div>
      <p data-testid="run-mode-label" className="border-b border-divider bg-surface-secondary px-3 py-2 text-[12px] leading-4 text-foreground-secondary">
        {modeSentence}
        {pending ? " Click an input handle to finish the connection." : ""}
      </p>
      {issues.length > 0 || storedIssues.length > 0 ? (
        <div data-testid="preflight-issues" className="border-b border-destructive bg-destructive-subtle px-3 py-2 text-[13px] leading-[18px] text-destructive">
          <ul>
            {(issues.length > 0 ? issues : storedIssues).slice(0, 4).map((issue) => (
              <li key={`${issue.code}-${issue.nodeId ?? issue.message}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="relative flex min-h-0 flex-1">
        {libraryOpen ? (
          <aside className="w-[240px] shrink-0 overflow-hidden border-r border-border bg-surface">
            <NodeLibrary onAdd={(type) => addNode(type)} />
          </aside>
        ) : null}
        <div className="relative min-w-0 flex-1">
          <StudioCanvas
            workflowId={workflow.id}
            selectedId={selectedId}
            nodes={workflow.nodes}
            edges={workflow.edges}
            onNodesChange={(changes) => {
              const list = changes.toArray()
              const removed = list.filter((change) => change.type === "remove").map((change) => change.id)
              const moved = list.flatMap((change) =>
                change.type === "position" && change.position ? [{ id: change.id, position: change.position }] : [],
              )
              for (const change of list) {
                if (change.type === "select" && change.selected) setSelectedId(change.id)
              }
              if (removed.length === 0 && moved.length === 0) return
              updateWorkflow(
                workflow.id,
                (current) => ({
                  ...current,
                  nodes: current.nodes
                    .filter((node) => !removed.includes(node.id))
                    .map((node) => {
                      const next = moved.find((item) => item.id === node.id)
                      return next ? { ...node, position: next.position } : node
                    }),
                  edges: current.edges.filter((edge) => !removed.includes(edge.source) && !removed.includes(edge.target)),
                }),
                { checkpoint: removed.length > 0 },
              )
            }}
            onConnect={connect}
            onEdgesDelete={(ids) =>
              updateWorkflow(workflow.id, (current) => ({
                ...current,
                edges: current.edges.filter((edge) => !ids.includes(edge.id)),
              }))
            }
            onDropNode={(type, position) => addNode(type as NodeType, position)}
            onNodeDragStart={() => checkpoint(workflow.id)}
            onHandleClick={onHandle}
          />
        </div>
        {inspectorOpen ? (
          <aside
            className={`w-[320px] shrink-0 overflow-y-auto border-l border-border bg-surface ${narrow ? "absolute inset-y-0 right-0 z-20 shadow-[var(--elevation-3)]" : ""}`}
          >
            <NodeInspector
              node={selected}
              result={selected ? latest?.nodeResults[selected.id] : undefined}
              models={health?.models ?? []}
              onFocus={() => checkpoint(workflow.id)}
              onChange={(data) =>
                updateWorkflow(
                  workflow.id,
                  (current) => ({
                    ...current,
                    nodes: current.nodes.map((node) => (node.id === selected?.id ? { ...node, data } : node)),
                  }),
                  { checkpoint: false },
                )
              }
              onDuplicate={() => {
                if (!selected) return
                const copy = {
                  ...selected,
                  id: crypto.randomUUID(),
                  position: { x: selected.position.x + 32, y: selected.position.y + 32 },
                  data: structuredClone(selected.data),
                }
                updateWorkflow(workflow.id, (current) => ({ ...current, nodes: [...current.nodes, copy] }))
                setSelectedId(copy.id)
              }}
              onDelete={() => {
                if (!selected) return
                updateWorkflow(workflow.id, (current) => ({
                  ...current,
                  nodes: current.nodes.filter((node) => node.id !== selected.id),
                  edges: current.edges.filter((edge) => edge.source !== selected.id && edge.target !== selected.id),
                }))
                setSelectedId(null)
              }}
            />
          </aside>
        ) : null}
      </div>
    </div>
  )
}
