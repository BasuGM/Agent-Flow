import type { NodeType } from "@/lib/schemas/workflow"

export const NODE_CATALOG: Record<
  NodeType,
  { title: string; description: string; category: string }
> = {
  textInput: {
    title: "Text Input",
    description: "Provides the text that starts the workflow.",
    category: "Inputs",
  },
  promptTemplate: {
    title: "Prompt Template",
    description: "Builds a prompt from the previous output.",
    category: "AI",
  },
  aiModel: {
    title: "AI Model",
    description: "Runs one local model inference step.",
    category: "AI",
  },
  condition: {
    title: "Condition",
    description: "Routes to a true or false branch.",
    category: "Logic",
  },
  textTransform: {
    title: "Text Transform",
    description: "Cleans or reshapes text without a model.",
    category: "Logic",
  },
  output: {
    title: "Output",
    description: "Shows the final text from this path.",
    category: "Results",
  },
}

export const NODE_CATEGORIES = ["Inputs", "AI", "Logic", "Results"] as const

export const OPERATOR_LABELS = {
  contains: "Contains",
  notContains: "Does not contain",
  equals: "Equals",
  isEmpty: "Is empty",
  isNotEmpty: "Is not empty",
} as const

export const TRANSFORM_LABELS = {
  upper: "Uppercase",
  lower: "Lowercase",
  trim: "Trim whitespace",
  replace: "Replace text",
  extract: "Extract text",
  combine: "Combine text",
} as const

export function nodeSummary(data: import("@/lib/schemas/workflow").NodeData): string {
  switch (data.type) {
    case "textInput":
      return data.text.trim() ? clip(data.text.trim()) : "No text yet"
    case "promptTemplate":
      return data.template.trim() ? clip(data.template.trim()) : "Empty template"
    case "aiModel":
      return data.model
    case "condition":
      return data.operator === "isEmpty" || data.operator === "isNotEmpty"
        ? OPERATOR_LABELS[data.operator]
        : `${OPERATOR_LABELS[data.operator]} “${clip(data.value || "…")}”`
    case "textTransform":
      return TRANSFORM_LABELS[data.operation]
    case "output":
      return data.format === "text" ? "Plain text" : data.format === "markdown" ? "Markdown" : "JSON"
  }
}

function clip(value: string): string {
  const line = value.replace(/\s+/g, " ")
  return line.length > 42 ? `${line.slice(0, 41)}…` : line
}

export const KNOWN_MODELS = [
  { id: "qwen3:0.6b", label: "Qwen3 0.6B", note: "Default · about 523 MB" },
  { id: "gemma3:270m", label: "Gemma 3 270M", note: "Optional" },
  { id: "qwen2.5:0.5b", label: "Qwen 2.5 0.5B", note: "Optional" },
  { id: "qwen3:1.7b", label: "Qwen3 1.7B", note: "Optional" },
] as const
