"use client"

import { executeWorkflow } from "@/engine/executor"
import { validateWorkflow, type ValidationIssue } from "@/engine/validator"
import { fetchOllamaHealth, streamGenerate } from "@/lib/ollama/client"
import type { RunMode, WorkflowDocument } from "@/lib/schemas/workflow"
import { saveExecution } from "@/lib/storage/db"
import { useExecutionStore } from "@/stores/execution-store"
import { useSettingsStore } from "@/stores/settings-store"

export async function startWorkflowRun(workflow: WorkflowDocument, mode: RunMode): Promise<void> {
  const store = useExecutionStore.getState()
  if (store.live?.status === "running") return
  const issues = validateWorkflow(workflow)
  if (issues.length > 0) {
    store.setIssues(issues)
    return
  }
  if (mode === "local") {
    const blocker = await localBlocker(workflow)
    if (blocker) {
      store.setIssues([blocker])
      return
    }
  }

  const settings = useSettingsStore.getState().settings
  const aiNode = workflow.nodes.find((node) => node.data.type === "aiModel")
  const model = aiNode?.data.type === "aiModel" ? aiNode.data.model : undefined
  const record = {
    id: crypto.randomUUID(),
    workflowId: workflow.id,
    workflowName: workflow.name,
    status: "running" as const,
    mode,
    model,
    startedAt: new Date().toISOString(),
    nodeResults: {},
    nodeCount: 0,
  }
  await saveExecution(record)
  const controller = new AbortController()
  useExecutionStore.getState().begin(record, controller)
  try {
    await executeWorkflow({
      workflow,
      mode,
      settings,
      signal: controller.signal,
      record,
      runLocalAi: streamGenerate,
      onUpdate: async (next, persist) => {
        if (persist) await saveExecution(next)
        useExecutionStore.getState().setLive(next)
      },
    })
  } finally {
    useExecutionStore.getState().clearController()
  }
}

export function stopWorkflowRun() {
  useExecutionStore.getState().controller?.abort()
}

async function localBlocker(workflow: WorkflowDocument): Promise<ValidationIssue | null> {
  const models = [
    ...new Set(
      workflow.nodes.flatMap((node) => (node.data.type === "aiModel" ? [node.data.model] : [])),
    ),
  ]
  try {
    const health = await fetchOllamaHealth()
    if (!health.ok) {
      return {
        code: "connection",
        message: `${health.error?.message ?? "Ollama is not running."} ${health.error?.hint ?? "Start it with ollama serve."}`.trim(),
      }
    }
    for (const model of models) {
      if (!health.models.some((item) => item.name === model)) {
        return {
          code: "connection",
          message: `Model ${model} is not installed. Run ollama pull ${model}.`,
        }
      }
    }
    return null
  } catch {
    return {
      code: "connection",
      message: "Ollama is not running. Start it with ollama serve.",
    }
  }
}
