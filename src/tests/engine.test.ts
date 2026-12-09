import { describe, expect, it, vi } from "vitest"
import { executeWorkflow } from "@/engine/executor"
import { executionOrder } from "@/engine/graph"
import { interruptStaleRuns } from "@/engine/interrupt"
import { substituteVariables } from "@/engine/prompt"
import { validateWorkflow } from "@/engine/validator"
import { parseImport } from "@/lib/schemas/workflow"
import type { ExecutionRecord, WorkflowDocument, WorkflowEdge, WorkflowNode } from "@/lib/schemas/workflow"
import { defaultSettings } from "@/lib/schemas/workflow"
import { templates } from "@/lib/templates"

function node(partial: WorkflowNode): WorkflowNode {
  return partial
}

function edge(partial: WorkflowEdge): WorkflowEdge {
  return partial
}

function workflow(nodes: WorkflowNode[], edges: WorkflowEdge[], templateId?: string): WorkflowDocument {
  return {
    id: "wf",
    name: "Test",
    schemaVersion: 1,
    nodes,
    edges,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    templateId,
  }
}

const input = node({
  id: "in",
  type: "textInput",
  position: { x: 0, y: 0 },
  data: { type: "textInput", label: "Input", text: "Hello world", multiline: true },
})

const output = node({
  id: "out",
  type: "output",
  position: { x: 200, y: 0 },
  data: { type: "output", format: "text" },
})

function record(mode: "demo" | "local" = "demo"): ExecutionRecord {
  return {
    id: "run",
    workflowId: "wf",
    workflowName: "Test",
    status: "running",
    mode,
    startedAt: "2026-01-01T00:00:00.000Z",
    nodeResults: {},
    nodeCount: 0,
  }
}

describe("validation", () => {
  it("requires one text input and a reachable output", () => {
    const issues = validateWorkflow(workflow([], []))
    expect(issues.map((issue) => issue.code)).toContain("text-input")
  })

  it("flags disconnected nodes, dead ends, and missing outputs", () => {
    const orphan = node({
      id: "ai",
      type: "aiModel",
      position: { x: 0, y: 80 },
      data: {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "",
        prompt: "{{input}}",
        temperature: 0.3,
        maxTokens: 64,
      },
    })
    const issues = validateWorkflow(workflow([input, orphan], []))
    expect(issues.some((issue) => issue.code === "disconnected")).toBe(true)
    expect(issues.some((issue) => issue.code === "output")).toBe(true)
    expect(issues.some((issue) => issue.code === "dead-end")).toBe(true)
  })

  it("rejects cycles, merges, and invalid handles", () => {
    const mid = node({
      id: "mid",
      type: "textTransform",
      position: { x: 80, y: 0 },
      data: { type: "textTransform", operation: "trim", find: "", replace: "", pattern: "" },
    })
    const cycled = validateWorkflow(
      workflow(
        [input, mid],
        [edge({ id: "a", source: "in", target: "mid" }), edge({ id: "b", source: "mid", target: "in" })],
      ),
    )
    expect(cycled.some((issue) => issue.code === "cycle" || issue.code === "connection")).toBe(true)

    const merged = validateWorkflow(
      workflow(
        [input, mid, output],
        [
          edge({ id: "a", source: "in", target: "mid" }),
          edge({ id: "b", source: "in", target: "out" }),
          edge({ id: "c", source: "mid", target: "out" }),
        ],
      ),
    )
    expect(merged.some((issue) => issue.code === "merge")).toBe(true)

    const condition = node({
      id: "cond",
      type: "condition",
      position: { x: 80, y: 0 },
      data: { type: "condition", operator: "contains", value: "Hello" },
    })
    const invalid = validateWorkflow(
      workflow(
        [input, condition, output],
        [
          edge({ id: "a", source: "in", target: "cond" }),
          edge({ id: "b", source: "cond", target: "out" }),
        ],
      ),
    )
    expect(invalid.some((issue) => issue.code === "connection")).toBe(true)
  })

  it("accepts the bundled templates", () => {
    for (const template of templates) {
      expect(validateWorkflow(template)).toEqual([])
    }
  })
})

describe("graph and prompts", () => {
  it("orders reachable nodes from the text input", () => {
    const prompt = node({
      id: "prompt",
      type: "promptTemplate",
      position: { x: 80, y: 0 },
      data: { type: "promptTemplate", template: "Summarize:\n{{input}}" },
    })
    const order = executionOrder(
      workflow(
        [output, prompt, input],
        [edge({ id: "a", source: "in", target: "prompt" }), edge({ id: "b", source: "prompt", target: "out" })],
      ),
    )
    expect(order.map((item) => item.id)).toEqual(["in", "prompt", "out"])
  })

  it("substitutes the input variable", () => {
    expect(substituteVariables("Summarize: {{ input }}", "Notes")).toBe("Summarize: Notes")
  })
})

describe("execution", () => {
  it("propagates values and skips the untaken branch", async () => {
    const condition = node({
      id: "cond",
      type: "condition",
      position: { x: 80, y: 0 },
      data: { type: "condition", operator: "contains", value: "Hello" },
    })
    const other = node({
      id: "other",
      type: "output",
      position: { x: 200, y: 80 },
      data: { type: "output", format: "text" },
    })
    const graph = workflow(
      [input, condition, output, other],
      [
        edge({ id: "a", source: "in", target: "cond" }),
        edge({ id: "b", source: "cond", target: "out", sourceHandle: "true" }),
        edge({ id: "c", source: "cond", target: "other", sourceHandle: "false" }),
      ],
    )
    const runLocalAi = vi.fn()
    const result = await executeWorkflow({
      workflow: graph,
      mode: "demo",
      settings: defaultSettings,
      signal: new AbortController().signal,
      record: record(),
      runLocalAi,
      onUpdate: () => undefined,
    })
    expect(runLocalAi).not.toHaveBeenCalled()
    expect(result.status).toBe("completed")
    expect(result.nodeResults.out?.output).toBe("Hello world")
    expect(result.nodeResults.other?.status).toBe("skipped")
    expect(result.finalOutput).toBe("Hello world")
  })

  it("stops after a failed node and leaves later nodes idle", async () => {
    const ai = node({
      id: "ai",
      type: "aiModel",
      position: { x: 80, y: 0 },
      data: {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "",
        prompt: "{{input}}",
        temperature: 0.3,
        maxTokens: 32,
      },
    })
    const graph = workflow(
      [input, ai, output],
      [edge({ id: "a", source: "in", target: "ai" }), edge({ id: "b", source: "ai", target: "out" })],
    )
    const result = await executeWorkflow({
      workflow: graph,
      mode: "local",
      settings: defaultSettings,
      signal: new AbortController().signal,
      record: record("local"),
      runLocalAi: async () => {
        throw new Error("Ollama is not running. Start it with ollama serve.")
      },
      onUpdate: () => undefined,
    })
    expect(result.status).toBe("failed")
    expect(result.nodeResults.ai?.status).toBe("failed")
    expect(result.nodeResults.ai?.simulated).toBeUndefined()
    expect(result.nodeResults.ai?.output ?? "").not.toContain("Simulated response")
    expect(result.nodeResults.out?.status).toBe("idle")
  })

  it("cancels a local request without substituting a demo reply", async () => {
    const ai = node({
      id: "ai",
      type: "aiModel",
      position: { x: 80, y: 0 },
      data: {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "",
        prompt: "{{input}}",
        temperature: 0.3,
        maxTokens: 32,
      },
    })
    const graph = workflow(
      [input, ai, output],
      [edge({ id: "a", source: "in", target: "ai" }), edge({ id: "b", source: "ai", target: "out" })],
    )
    const controller = new AbortController()
    const result = await executeWorkflow({
      workflow: graph,
      mode: "local",
      settings: defaultSettings,
      signal: controller.signal,
      record: record("local"),
      runLocalAi: (_request, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            const error = new Error("aborted")
            error.name = "AbortError"
            reject(error)
          })
          controller.abort()
        }),
      onUpdate: () => undefined,
    })
    expect(result.status).toBe("cancelled")
    expect(result.nodeResults.ai?.status).toBe("cancelled")
    expect(result.nodeResults.ai?.output ?? "").not.toContain("Simulated response")
    expect(result.nodeResults.out?.status).toBe("cancelled")
  })

  it("labels demo model output as simulated", async () => {
    const summarizer = templates[0]
    const result = await executeWorkflow({
      workflow: summarizer,
      mode: "demo",
      settings: defaultSettings,
      signal: new AbortController().signal,
      record: { ...record(), workflowId: summarizer.id, workflowName: summarizer.name },
      runLocalAi: vi.fn(),
      onUpdate: () => undefined,
    })
    const ai = Object.values(result.nodeResults).find((item) => item.simulated)
    expect(ai?.output).toContain("Simulated response")
    expect(result.status).toBe("completed")
  })
})

describe("persistence helpers", () => {
  it("rejects an invalid import and a removed node type", () => {
    expect(parseImport({ schemaVersion: 2, workflows: [] }).ok).toBe(false)
    expect(parseImport({ schemaVersion: 1, nodes: [{ type: "httpRequest" }] }).ok).toBe(false)
  })

  it("marks unfinished runs interrupted", () => {
    const running = record()
    const [next] = interruptStaleRuns([running], "2026-01-01T00:00:02.000Z")
    expect(next?.status).toBe("interrupted")
    expect(next?.error).toMatch(/session ended/i)
    expect(next?.durationMs).toBe(2000)
    const completed = { ...running, status: "completed" as const }
    expect(interruptStaleRuns([completed], "2026-01-01T00:00:02.000Z")[0]?.status).toBe("completed")
  })
})
