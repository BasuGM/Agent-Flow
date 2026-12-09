import { substituteVariables } from "@/engine/prompt"
import type { AppSettings, NodeData, RunMode, WorkflowDocument, WorkflowNode } from "@/lib/schemas/workflow"

export interface HandlerResult {
  text: string
  branch?: boolean
  simulated?: boolean
  tokenUsage?: { prompt?: number; completion?: number }
}

export interface LocalAiRequest {
  model: string
  system: string
  prompt: string
  temperature: number
  maxTokens: number
  contextLength: number
}

export type LocalAiRunner = (
  request: LocalAiRequest,
  signal: AbortSignal,
  onDelta: (text: string) => void,
) => Promise<HandlerResult>

export interface HandlerContext {
  workflow: WorkflowDocument
  node: WorkflowNode
  input: string
  mode: RunMode
  settings: AppSettings
  signal: AbortSignal
  onDelta?: (text: string) => void
  runLocalAi: LocalAiRunner
}

export async function runNodeHandler(context: HandlerContext): Promise<HandlerResult> {
  const data = context.node.data
  switch (data.type) {
    case "textInput":
      return { text: data.text }
    case "promptTemplate":
      return { text: substituteVariables(data.template, context.input) }
    case "condition":
      return { text: context.input, branch: evaluateCondition(context.input, data) }
    case "textTransform":
      return { text: transformText(context.input, data) }
    case "output":
      return { text: context.input }
    case "aiModel":
      return runAi(context, data)
  }
}

function evaluateCondition(input: string, data: Extract<NodeData, { type: "condition" }>): boolean {
  switch (data.operator) {
    case "contains":
      return input.includes(data.value)
    case "notContains":
      return !input.includes(data.value)
    case "equals":
      return input === data.value
    case "isEmpty":
      return input.trim() === ""
    case "isNotEmpty":
      return input.trim() !== ""
  }
}

function transformText(input: string, data: Extract<NodeData, { type: "textTransform" }>): string {
  switch (data.operation) {
    case "upper":
      return input.toUpperCase()
    case "lower":
      return input.toLowerCase()
    case "trim":
      return input.trim()
    case "replace":
      return data.find ? input.replaceAll(data.find, data.replace) : input
    case "extract": {
      if (!data.pattern) return ""
      try {
        const match = input.match(new RegExp(data.pattern))
        return match?.[1] ?? match?.[0] ?? ""
      } catch {
        throw new Error("The extract pattern is not a valid regular expression.")
      }
    }
    case "combine":
      return [input, data.replace].filter((part) => part.trim().length > 0).join("\n")
  }
}

async function runAi(
  context: HandlerContext,
  data: Extract<NodeData, { type: "aiModel" }>,
): Promise<HandlerResult> {
  const prompt = substituteVariables(data.prompt || "{{input}}", context.input)
  if (context.mode === "demo") {
    await delay(280, context.signal)
    const text = demoResponse(context.workflow, data, context.input, prompt)
    context.onDelta?.(text)
    return { text, simulated: true }
  }
  return context.runLocalAi(
    {
      model: data.model,
      system: data.system,
      prompt,
      temperature: data.temperature,
      maxTokens: data.maxTokens,
      contextLength: context.settings.contextLength,
    },
    context.signal,
    (text) => context.onDelta?.(text),
  )
}

export function demoResponse(
  workflow: WorkflowDocument,
  data: Extract<NodeData, { type: "aiModel" }>,
  input: string,
  prompt: string,
): string {
  const template = workflow.templateId
  if (template === "sentiment-analyzer" || /sentiment/i.test(data.system)) {
    const negative = /\b(bad|sad|angry|terrible|hate|awful|poor|worst|disappoint)\b/i.test(input)
    return `Simulated response\n\n${negative ? "negative" : "positive"}`
  }
  if (template === "translator" || /translat/i.test(prompt)) {
    return "Simulated response\n\nHola. This is a demo translation, not model output."
  }
  if (template === "code-explainer" || /explain/i.test(data.system)) {
    return "Simulated response\n\nThis snippet defines a small function and returns its result. Demo mode did not call a model."
  }
  if (template === "email-writer" || /email/i.test(prompt)) {
    return "Simulated response\n\nSubject: Following up\n\nHello,\n\nThanks for the note. I will send a short update tomorrow.\n\nBest regards"
  }
  if (template === "content-writer" && /editor/i.test(data.system)) {
    return "Simulated response\n\nEdited draft: keep the tips short, specific, and easy to scan."
  }
  if (template === "content-writer" || template === "text-summarizer" || /summar/i.test(prompt)) {
    const excerpt = input.replace(/\s+/g, " ").trim().slice(0, 80)
    return `Simulated response\n\n- ${excerpt || "The input is ready to summarize"}\n- Keep the result short\n- Demo mode did not call a model`
  }
  const excerpt = input.replace(/\s+/g, " ").trim().slice(0, 160)
  return `Simulated response\n\nDemo mode did not call a local model.${excerpt ? `\n\nInput: ${excerpt}` : ""}`
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    throw abortError()
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(abortError())
    }
    signal.addEventListener("abort", onAbort, { once: true })
  })
}

function abortError(): Error {
  const error = new Error("The run was cancelled.")
  error.name = "AbortError"
  return error
}
