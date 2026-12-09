"use client"

import { create } from "zustand"
import { interruptStaleRuns } from "@/engine/interrupt"
import type { ExecutionRecord } from "@/lib/schemas/workflow"
import type { ValidationIssue } from "@/engine/validator"
import { clearExecutions, listExecutions, saveExecution } from "@/lib/storage/db"

interface ExecutionState {
  executions: ExecutionRecord[]
  hydrated: boolean
  live: ExecutionRecord | null
  controller: AbortController | null
  issues: ValidationIssue[]
  hydrate: () => Promise<void>
  setIssues: (issues: ValidationIssue[]) => void
  begin: (record: ExecutionRecord, controller: AbortController) => void
  setLive: (record: ExecutionRecord) => void
  clearController: () => void
  replaceExecutions: (records: ExecutionRecord[]) => void
}

function upsert(records: ExecutionRecord[], record: ExecutionRecord): ExecutionRecord[] {
  const next = records.filter((item) => item.id !== record.id)
  next.unshift(record)
  return next.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  executions: [],
  hydrated: false,
  live: null,
  controller: null,
  issues: [],
  hydrate: async () => {
    const records = await listExecutions()
    const finishedAt = new Date().toISOString()
    const next = interruptStaleRuns(records, finishedAt)
    await Promise.all(
      next
        .filter((record, index) => record.status === "interrupted" && records[index]?.status === "running")
        .map((record) => saveExecution(record)),
    )
    set({ executions: next.sort((a, b) => b.startedAt.localeCompare(a.startedAt)), hydrated: true })
  },
  setIssues: (issues) => set({ issues }),
  begin: (record, controller) =>
    set({
      live: record,
      controller,
      issues: [],
      executions: upsert(get().executions, record),
    }),
  setLive: (record) => set({ live: record, executions: upsert(get().executions, record) }),
  clearController: () => set({ controller: null }),
  replaceExecutions: (records) => set({ executions: records, live: null }),
}))

export async function clearExecutionHistory() {
  await clearExecutions()
  useExecutionStore.getState().replaceExecutions([])
}
