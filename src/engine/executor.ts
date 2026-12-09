import { runNodeHandler, type LocalAiRunner } from "@/engine/handlers"
import { reachableIds } from "@/engine/validator"
import type {
  AppSettings,
  ExecutionRecord,
  NodeResult,
  RunMode,
  WorkflowDocument,
  WorkflowEdge,
  WorkflowNode,
} from "@/lib/schemas/workflow"

export interface ExecuteOptions {
  workflow: WorkflowDocument
  mode: RunMode
  settings: AppSettings
  signal: AbortSignal
  record: ExecutionRecord
  runLocalAi: LocalAiRunner
  onUpdate: (record: ExecutionRecord, persist: boolean) => void | Promise<void>
}

export async function executeWorkflow(options: ExecuteOptions): Promise<ExecutionRecord> {
  const { workflow } = options
  const start = workflow.nodes.find((node) => node.type === "textInput")
  if (!start) {
    return await finish(options, {
      ...options.record,
      status: "failed",
      error: "Add one Text Input node to start the workflow.",
    })
  }

  const reachable = reachableIds(start.id, workflow.edges)
  const record = structuredClone(options.record)
  for (const node of workflow.nodes) {
    if (!reachable.has(node.id)) continue
    record.nodeResults[node.id] = {
      nodeId: node.id,
      status: "queued",
    }
  }
  await options.onUpdate(record, true)

  const outputs = new Map<string, string>()
  await runNode(options, record, start, outputs)
  return await finalize(options, record)
}

async function runNode(
  options: ExecuteOptions,
  record: ExecutionRecord,
  node: WorkflowNode,
  outputs: Map<string, string>,
): Promise<void> {
  if (options.signal.aborted) {
    cancelPending(record)
    return
  }
  const started = Date.now()
  record.nodeResults[node.id] = {
    nodeId: node.id,
    status: "running",
    startedAt: new Date(started).toISOString(),
  }
  await options.onUpdate(record, true)

  const parent = options.workflow.edges.find((edge) => edge.target === node.id)
  const input = parent ? outputs.get(parent.source) ?? "" : ""

  try {
    const result = await runNodeHandler({
      workflow: options.workflow,
      node,
      input,
      mode: options.mode,
      settings: options.settings,
      signal: options.signal,
      runLocalAi: options.runLocalAi,
      onDelta: (text) => {
        const current = record.nodeResults[node.id]
        if (!current || current.status !== "running") return
        current.output = text
        void options.onUpdate(record, false)
      },
    })
    if (options.signal.aborted) {
      mark(record, node.id, "cancelled", started)
      cancelPending(record)
      return
    }
    outputs.set(node.id, result.text)
    record.nodeResults[node.id] = {
      nodeId: node.id,
      status: "completed",
      output: result.text,
      simulated: options.mode === "demo" ? result.simulated : undefined,
      tokenUsage: result.tokenUsage,
      startedAt: new Date(started).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    }
    await options.onUpdate(record, true)

    if (node.data.type === "condition") {
      const taken = result.branch ? "true" : "false"
      const other = taken === "true" ? "false" : "true"
      skipBranch(options.workflow, record, node.id, other)
      await options.onUpdate(record, true)
      const next = edgeFrom(options.workflow.edges, node.id, taken)
      if (next) {
        const target = options.workflow.nodes.find((item) => item.id === next.target)
        if (target) await runNode(options, record, target, outputs)
      }
      return
    }

    const next = options.workflow.edges.find((edge) => edge.source === node.id)
    if (!next) return
    const target = options.workflow.nodes.find((item) => item.id === next.target)
    if (target) await runNode(options, record, target, outputs)
  } catch (error) {
    if (isAbort(error) || options.signal.aborted) {
      mark(record, node.id, "cancelled", started, "The run was cancelled.")
      cancelPending(record)
      await options.onUpdate(record, true)
      return
    }
    const message = error instanceof Error ? error.message : "This node failed."
    record.nodeResults[node.id] = {
      nodeId: node.id,
      status: "failed",
      error: message,
      startedAt: new Date(started).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    }
    idlePending(record)
    record.error = message
    await options.onUpdate(record, true)
  }
}

async function finalize(options: ExecuteOptions, record: ExecutionRecord): Promise<ExecutionRecord> {
  if (record.status === "running") {
    const failed = Object.values(record.nodeResults).find((result) => result.status === "failed")
    const cancelled = options.signal.aborted || Object.values(record.nodeResults).some((result) => result.status === "cancelled")
    record.status = failed ? "failed" : cancelled ? "cancelled" : "completed"
    if (failed) record.error = failed.error
    if (record.status === "cancelled" && !record.error) record.error = "The run was cancelled."
  }
  const completedOutputs = options.workflow.nodes
    .filter((node) => node.type === "output" && record.nodeResults[node.id]?.status === "completed")
    .map((node) => record.nodeResults[node.id]?.output ?? "")
  record.finalOutput = completedOutputs.filter(Boolean).join("\n\n")
  record.nodeCount = Object.values(record.nodeResults).filter((result) => result.status === "completed").length
  record.tokenUsage = sumTokens(Object.values(record.nodeResults))
  const aiNode = options.workflow.nodes.find((node) => node.data.type === "aiModel")
  record.model = aiNode?.data.type === "aiModel" ? aiNode.data.model : undefined
  record.finishedAt = new Date().toISOString()
  record.durationMs = Math.max(0, Date.parse(record.finishedAt) - Date.parse(record.startedAt))
  await options.onUpdate(record, true)
  return record
}

async function finish(options: ExecuteOptions, record: ExecutionRecord): Promise<ExecutionRecord> {
  record.finishedAt = new Date().toISOString()
  record.durationMs = Math.max(0, Date.parse(record.finishedAt) - Date.parse(record.startedAt))
  await options.onUpdate(record, true)
  return record
}

function skipBranch(workflow: WorkflowDocument, record: ExecutionRecord, sourceId: string, handle: "true" | "false") {
  const edge = edgeFrom(workflow.edges, sourceId, handle)
  if (!edge) return
  const pending = [edge.target]
  const seen = new Set<string>()
  while (pending.length > 0) {
    const id = pending.shift()
    if (!id || seen.has(id)) continue
    seen.add(id)
    const current = record.nodeResults[id]
    if (current && current.status !== "completed" && current.status !== "failed") {
      record.nodeResults[id] = { nodeId: id, status: "skipped" }
    }
    for (const next of workflow.edges.filter((item) => item.source === id)) pending.push(next.target)
  }
}

function edgeFrom(edges: WorkflowEdge[], source: string, handle: "true" | "false") {
  return edges.find((edge) => edge.source === source && edge.sourceHandle === handle)
}

function cancelPending(record: ExecutionRecord) {
  for (const [id, result] of Object.entries(record.nodeResults)) {
    if (result.status === "queued" || result.status === "running") {
      record.nodeResults[id] = { ...result, status: "cancelled", finishedAt: new Date().toISOString() }
    }
  }
}

function idlePending(record: ExecutionRecord) {
  for (const [id, result] of Object.entries(record.nodeResults)) {
    if (result.status === "queued") {
      record.nodeResults[id] = { ...result, status: "idle" }
    }
  }
}

function mark(
  record: ExecutionRecord,
  nodeId: string,
  status: NodeResult["status"],
  started: number,
  error?: string,
) {
  record.nodeResults[nodeId] = {
    nodeId,
    status,
    error,
    startedAt: new Date(started).toISOString(),
    finishedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
  }
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError"
}

function sumTokens(results: NodeResult[]): ExecutionRecord["tokenUsage"] {
  let prompt = 0
  let completion = 0
  let any = false
  for (const result of results) {
    if (result.tokenUsage?.prompt) {
      prompt += result.tokenUsage.prompt
      any = true
    }
    if (result.tokenUsage?.completion) {
      completion += result.tokenUsage.completion
      any = true
    }
  }
  return any ? { prompt, completion } : undefined
}
