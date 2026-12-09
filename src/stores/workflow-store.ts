"use client"

import { create } from "zustand"
import type { WorkflowDocument, WorkflowEdge, WorkflowNode } from "@/lib/schemas/workflow"
import { deleteWorkflowRecord, listWorkflows, saveWorkflow } from "@/lib/storage/db"
import { createBlankWorkflow } from "@/lib/workflow-factory"

interface Snapshot {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
}

interface WorkflowState {
  workflows: WorkflowDocument[]
  hydrated: boolean
  storageError: string | null
  past: Record<string, Snapshot[]>
  future: Record<string, Snapshot[]>
  saveState: Record<string, "saved" | "saving" | "unsaved">
  hydrate: () => Promise<void>
  createWorkflow: (workflow?: WorkflowDocument) => Promise<WorkflowDocument>
  deleteWorkflow: (id: string) => Promise<void>
  checkpoint: (id: string) => void
  updateWorkflow: (
    id: string,
    recipe: (workflow: WorkflowDocument) => WorkflowDocument,
    options?: { checkpoint?: boolean },
  ) => void
  undo: (id: string) => void
  redo: (id: string) => void
  flush: (id: string) => Promise<void>
  upsertMany: (workflows: WorkflowDocument[]) => Promise<void>
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()

function snapshot(workflow: WorkflowDocument): Snapshot {
  return { nodes: structuredClone(workflow.nodes), edges: structuredClone(workflow.edges) }
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflows: [],
  hydrated: false,
  storageError: null,
  past: {},
  future: {},
  saveState: {},
  hydrate: async () => {
    try {
      const workflows = await listWorkflows()
      workflows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      set({ workflows, hydrated: true, storageError: null })
    } catch (error) {
      set({
        hydrated: true,
        storageError: error instanceof Error ? error.message : "Local storage is unavailable.",
      })
    }
  },
  createWorkflow: async (workflow = createBlankWorkflow()) => {
    await saveWorkflow(workflow)
    set({
      workflows: [workflow, ...get().workflows.filter((item) => item.id !== workflow.id)],
      saveState: { ...get().saveState, [workflow.id]: "saved" },
    })
    return workflow
  },
  deleteWorkflow: async (id) => {
    const timer = timers.get(id)
    if (timer) clearTimeout(timer)
    await deleteWorkflowRecord(id)
    const past = { ...get().past }
    const future = { ...get().future }
    const saveState = { ...get().saveState }
    delete past[id]
    delete future[id]
    delete saveState[id]
    set({ workflows: get().workflows.filter((item) => item.id !== id), past, future, saveState })
  },
  checkpoint: (id) => {
    const workflow = get().workflows.find((item) => item.id === id)
    if (!workflow) return
    const past = get().past[id] ?? []
    const snap = snapshot(workflow)
    const last = past[past.length - 1]
    if (last && JSON.stringify(last) === JSON.stringify(snap)) return
    set({
      past: { ...get().past, [id]: [...past, snap].slice(-50) },
      future: { ...get().future, [id]: [] },
    })
  },
  updateWorkflow: (id, recipe, options) => {
    if (options?.checkpoint !== false) get().checkpoint(id)
    const current = get().workflows.find((item) => item.id === id)
    if (!current) return
    const next = { ...recipe(current), updatedAt: new Date().toISOString() }
    set({
      workflows: get().workflows.map((item) => (item.id === id ? next : item)),
      saveState: { ...get().saveState, [id]: "unsaved" },
    })
    const existing = timers.get(id)
    if (existing) clearTimeout(existing)
    timers.set(
      id,
      setTimeout(() => {
        void get().flush(id)
      }, 500),
    )
  },
  undo: (id) => {
    const past = [...(get().past[id] ?? [])]
    const snap = past.pop()
    const current = get().workflows.find((item) => item.id === id)
    if (!snap || !current) return
    const future = [...(get().future[id] ?? []), snapshot(current)]
    const next = { ...current, nodes: snap.nodes, edges: snap.edges, updatedAt: new Date().toISOString() }
    set({
      past: { ...get().past, [id]: past },
      future: { ...get().future, [id]: future },
      workflows: get().workflows.map((item) => (item.id === id ? next : item)),
      saveState: { ...get().saveState, [id]: "unsaved" },
    })
    void get().flush(id)
  },
  redo: (id) => {
    const future = [...(get().future[id] ?? [])]
    const snap = future.pop()
    const current = get().workflows.find((item) => item.id === id)
    if (!snap || !current) return
    const past = [...(get().past[id] ?? []), snapshot(current)].slice(-50)
    const next = { ...current, nodes: snap.nodes, edges: snap.edges, updatedAt: new Date().toISOString() }
    set({
      past: { ...get().past, [id]: past },
      future: { ...get().future, [id]: future },
      workflows: get().workflows.map((item) => (item.id === id ? next : item)),
      saveState: { ...get().saveState, [id]: "unsaved" },
    })
    void get().flush(id)
  },
  flush: async (id) => {
    const workflow = get().workflows.find((item) => item.id === id)
    if (!workflow) return
    set({ saveState: { ...get().saveState, [id]: "saving" } })
    await saveWorkflow(workflow)
    if (get().workflows.find((item) => item.id === id)?.updatedAt === workflow.updatedAt) {
      set({ saveState: { ...get().saveState, [id]: "saved" } })
    }
  },
  upsertMany: async (workflows) => {
    for (const workflow of workflows) await saveWorkflow(workflow)
    const byId = new Map(get().workflows.map((workflow) => [workflow.id, workflow]))
    for (const workflow of workflows) byId.set(workflow.id, workflow)
    set({
      workflows: [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    })
  },
}))
