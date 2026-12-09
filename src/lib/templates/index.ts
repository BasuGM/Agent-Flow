import type { WorkflowDocument, WorkflowEdge, WorkflowNode } from "@/lib/schemas/workflow"

function node(
  id: string,
  type: WorkflowNode["type"],
  x: number,
  y: number,
  data: WorkflowNode["data"],
): WorkflowNode {
  return { id, type, position: { x, y }, data }
}

function edge(
  id: string,
  source: string,
  target: string,
  sourceHandle?: "true" | "false",
): WorkflowEdge {
  return { id, source, target, sourceHandle: sourceHandle ?? null }
}

function document(
  templateId: string,
  name: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): WorkflowDocument {
  return {
    id: templateId,
    name,
    schemaVersion: 1,
    nodes,
    edges,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    templateId,
  }
}

export const templates: WorkflowDocument[] = [
  document(
    "text-summarizer",
    "Text Summarizer",
    [
      node("sum-input", "textInput", 40, 140, {
        type: "textInput",
        label: "Notes",
        multiline: true,
        text: "Local models can summarize notes without sending them to a cloud API. AgentFlow keeps the workflow on this computer.",
      }),
      node("sum-ai", "aiModel", 360, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Summarize in three short bullets.",
        prompt: "Summarize this text:\n\n{{input}}",
        temperature: 0.3,
        maxTokens: 160,
      }),
      node("sum-output", "output", 680, 140, { type: "output", format: "markdown" }),
    ],
    [edge("sum-e1", "sum-input", "sum-ai"), edge("sum-e2", "sum-ai", "sum-output")],
  ),
  document(
    "translator",
    "Translator",
    [
      node("tr-input", "textInput", 40, 140, {
        type: "textInput",
        label: "Source",
        multiline: true,
        text: "Good morning, the build passed.",
      }),
      node("tr-prompt", "promptTemplate", 340, 140, {
        type: "promptTemplate",
        template: "Translate this text to Spanish:\n\n{{input}}",
      }),
      node("tr-ai", "aiModel", 640, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Translate into Spanish. Keep it short.",
        prompt: "{{input}}",
        temperature: 0.3,
        maxTokens: 160,
      }),
      node("tr-output", "output", 940, 140, { type: "output", format: "text" }),
    ],
    [
      edge("tr-e1", "tr-input", "tr-prompt"),
      edge("tr-e2", "tr-prompt", "tr-ai"),
      edge("tr-e3", "tr-ai", "tr-output"),
    ],
  ),
  document(
    "sentiment-analyzer",
    "Sentiment Analyzer",
    [
      node("se-input", "textInput", 40, 180, {
        type: "textInput",
        label: "Feedback",
        multiline: true,
        text: "The demo was clear and the results were useful.",
      }),
      node("se-ai", "aiModel", 340, 180, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Reply with one word: positive or negative.",
        prompt: "Classify the sentiment:\n\n{{input}}",
        temperature: 0.2,
        maxTokens: 16,
      }),
      node("se-condition", "condition", 640, 180, {
        type: "condition",
        operator: "contains",
        value: "positive",
      }),
      node("se-true", "output", 940, 80, { type: "output", format: "text" }),
      node("se-false", "output", 940, 280, { type: "output", format: "text" }),
    ],
    [
      edge("se-e1", "se-input", "se-ai"),
      edge("se-e2", "se-ai", "se-condition"),
      edge("se-e3", "se-condition", "se-true", "true"),
      edge("se-e4", "se-condition", "se-false", "false"),
    ],
  ),
  document(
    "code-explainer",
    "Code Explainer",
    [
      node("code-input", "textInput", 40, 140, {
        type: "textInput",
        label: "Snippet",
        multiline: true,
        text: "function add(a, b) {\n  return a + b\n}",
      }),
      node("code-ai", "aiModel", 360, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Explain the code in two short sentences.",
        prompt: "Explain this code:\n\n{{input}}",
        temperature: 0.3,
        maxTokens: 160,
      }),
      node("code-output", "output", 680, 140, { type: "output", format: "text" }),
    ],
    [edge("code-e1", "code-input", "code-ai"), edge("code-e2", "code-ai", "code-output")],
  ),
  document(
    "email-writer",
    "Email Writer",
    [
      node("em-input", "textInput", 40, 140, {
        type: "textInput",
        label: "Brief",
        multiline: true,
        text: "Ask Priya for the Tuesday notes and thank her.",
      }),
      node("em-prompt", "promptTemplate", 340, 140, {
        type: "promptTemplate",
        template: "Write a short professional email from this brief:\n\n{{input}}",
      }),
      node("em-ai", "aiModel", 640, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Write a brief professional email.",
        prompt: "{{input}}",
        temperature: 0.4,
        maxTokens: 180,
      }),
      node("em-output", "output", 940, 140, { type: "output", format: "text" }),
    ],
    [
      edge("em-e1", "em-input", "em-prompt"),
      edge("em-e2", "em-prompt", "em-ai"),
      edge("em-e3", "em-ai", "em-output"),
    ],
  ),
  document(
    "content-writer",
    "Multi-step Content Writer",
    [
      node("cw-input", "textInput", 40, 140, {
        type: "textInput",
        label: "Topic",
        multiline: true,
        text: "Write three short tips for saving battery on a laptop.",
      }),
      node("cw-writer", "aiModel", 340, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "Write three short tips.",
        prompt: "{{input}}",
        temperature: 0.4,
        maxTokens: 180,
      }),
      node("cw-editor", "aiModel", 640, 140, {
        type: "aiModel",
        model: "qwen3:0.6b",
        system: "You are an editor. Make the draft shorter.",
        prompt: "Edit this draft:\n\n{{input}}",
        temperature: 0.3,
        maxTokens: 180,
      }),
      node("cw-output", "output", 940, 140, { type: "output", format: "markdown" }),
    ],
    [
      edge("cw-e1", "cw-input", "cw-writer"),
      edge("cw-e2", "cw-writer", "cw-editor"),
      edge("cw-e3", "cw-editor", "cw-output"),
    ],
  ),
]

export function instantiateTemplate(template: WorkflowDocument): WorkflowDocument {
  const map = new Map(template.nodes.map((item) => [item.id, crypto.randomUUID()]))
  const now = new Date().toISOString()
  return {
    ...structuredClone(template),
    id: crypto.randomUUID(),
    nodes: template.nodes.map((item) => ({ ...item, id: map.get(item.id) ?? item.id })),
    edges: template.edges.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
      source: map.get(item.source) ?? item.source,
      target: map.get(item.target) ?? item.target,
    })),
    createdAt: now,
    updatedAt: now,
    templateId: template.templateId,
  }
}
