import { z } from "zod"

export const SCHEMA_VERSION = 1 as const

export const nodeTypeSchema = z.enum([
  "textInput",
  "promptTemplate",
  "aiModel",
  "condition",
  "textTransform",
  "output",
])

export const nodeStatusSchema = z.enum([
  "idle",
  "queued",
  "running",
  "completed",
  "failed",
  "skipped",
  "cancelled",
])

export const runStatusSchema = z.enum([
  "running",
  "completed",
  "failed",
  "cancelled",
  "interrupted",
])

export const runModeSchema = z.enum(["demo", "local"])

export const conditionOperatorSchema = z.enum([
  "contains",
  "notContains",
  "equals",
  "isEmpty",
  "isNotEmpty",
])

export const transformOperationSchema = z.enum([
  "upper",
  "lower",
  "trim",
  "replace",
  "extract",
  "combine",
])

export const outputFormatSchema = z.enum(["text", "markdown", "json"])

export const textInputDataSchema = z.object({
  type: z.literal("textInput"),
  label: z.string(),
  text: z.string(),
  multiline: z.boolean(),
})

export const promptTemplateDataSchema = z.object({
  type: z.literal("promptTemplate"),
  template: z.string(),
})

export const aiModelDataSchema = z.object({
  type: z.literal("aiModel"),
  model: z.string().min(1),
  system: z.string(),
  prompt: z.string(),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().int().positive().max(4096),
})

export const conditionDataSchema = z.object({
  type: z.literal("condition"),
  operator: conditionOperatorSchema,
  value: z.string(),
})

export const textTransformDataSchema = z.object({
  type: z.literal("textTransform"),
  operation: transformOperationSchema,
  find: z.string(),
  replace: z.string(),
  pattern: z.string(),
})

export const outputDataSchema = z.object({
  type: z.literal("output"),
  format: outputFormatSchema,
})

export const nodeDataSchema = z.discriminatedUnion("type", [
  textInputDataSchema,
  promptTemplateDataSchema,
  aiModelDataSchema,
  conditionDataSchema,
  textTransformDataSchema,
  outputDataSchema,
])

export const workflowNodeSchema = z
  .object({
    id: z.string().min(1),
    type: nodeTypeSchema,
    position: z.object({
      x: z.number(),
      y: z.number(),
    }),
    data: nodeDataSchema,
  })
  .refine((node) => node.type === node.data.type, {
    message: "Node type does not match its configuration.",
  })

export const workflowEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  sourceHandle: z.enum(["true", "false"]).nullable().optional(),
})

export const workflowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  schemaVersion: z.literal(SCHEMA_VERSION),
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
  templateId: z.string().optional(),
})

export const tokenUsageSchema = z.object({
  prompt: z.number().optional(),
  completion: z.number().optional(),
})

export const nodeResultSchema = z.object({
  nodeId: z.string(),
  status: nodeStatusSchema,
  output: z.string().optional(),
  error: z.string().optional(),
  durationMs: z.number().optional(),
  simulated: z.boolean().optional(),
  tokenUsage: tokenUsageSchema.optional(),
  startedAt: z.string().optional(),
  finishedAt: z.string().optional(),
})

export const executionSchema = z.object({
  id: z.string().min(1),
  workflowId: z.string().min(1),
  workflowName: z.string(),
  status: runStatusSchema,
  mode: runModeSchema,
  model: z.string().optional(),
  startedAt: z.string(),
  finishedAt: z.string().optional(),
  durationMs: z.number().optional(),
  nodeResults: z.record(z.string(), nodeResultSchema),
  finalOutput: z.string().optional(),
  error: z.string().optional(),
  tokenUsage: tokenUsageSchema.optional(),
  nodeCount: z.number().int().nonnegative(),
})

export const themeSchema = z.enum(["light", "dark", "system"])

export const settingsSchema = z.object({
  id: z.literal("app"),
  workspaceName: z.string().min(1),
  theme: themeSchema,
  runMode: runModeSchema,
  defaultModel: z.string().min(1),
  temperature: z.number().min(0).max(2),
  contextLength: z.number().int().positive().max(8192),
  maxOutputTokens: z.number().int().positive().max(4096),
})

export const bundleSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.string(),
  workflows: z.array(workflowSchema),
  executions: z.array(executionSchema).optional(),
  settings: settingsSchema.optional(),
})

export type NodeType = z.infer<typeof nodeTypeSchema>
export type NodeStatus = z.infer<typeof nodeStatusSchema>
export type RunStatus = z.infer<typeof runStatusSchema>
export type RunMode = z.infer<typeof runModeSchema>
export type ConditionOperator = z.infer<typeof conditionOperatorSchema>
export type TransformOperation = z.infer<typeof transformOperationSchema>
export type OutputFormat = z.infer<typeof outputFormatSchema>
export type NodeData = z.infer<typeof nodeDataSchema>
export type WorkflowNode = z.infer<typeof workflowNodeSchema>
export type WorkflowEdge = z.infer<typeof workflowEdgeSchema>
export type WorkflowDocument = z.infer<typeof workflowSchema>
export type TokenUsage = z.infer<typeof tokenUsageSchema>
export type NodeResult = z.infer<typeof nodeResultSchema>
export type ExecutionRecord = z.infer<typeof executionSchema>
export type AppSettings = z.infer<typeof settingsSchema>
export type ThemePreference = z.infer<typeof themeSchema>
export type ExportBundle = z.infer<typeof bundleSchema>

export const defaultSettings: AppSettings = {
  id: "app",
  workspaceName: "My Workspace",
  theme: "light",
  runMode: "demo",
  defaultModel: "qwen3:0.6b",
  temperature: 0.3,
  contextLength: 2048,
  maxOutputTokens: 256,
}

export function createNodeData(
  type: NodeType,
  settings: Pick<AppSettings, "defaultModel" | "temperature" | "maxOutputTokens"> = defaultSettings,
): NodeData {
  switch (type) {
    case "textInput":
      return { type, label: "Input", text: "", multiline: true }
    case "promptTemplate":
      return {
        type,
        template: "Summarize the following content:\n\n{{input}}",
      }
    case "aiModel":
      return {
        type,
        model: settings.defaultModel,
        system: "You are a concise assistant.",
        prompt: "{{input}}",
        temperature: settings.temperature,
        maxTokens: settings.maxOutputTokens,
      }
    case "condition":
      return { type, operator: "contains", value: "" }
    case "textTransform":
      return { type, operation: "trim", find: "", replace: "", pattern: "" }
    case "output":
      return { type, format: "text" }
  }
}

export function parseImport(value: unknown):
  | {
      ok: true
      workflows: WorkflowDocument[]
      executions: ExecutionRecord[]
      settings?: AppSettings
    }
  | { ok: false; message: string } {
  const bundle = bundleSchema.safeParse(value)
  if (bundle.success) {
    return {
      ok: true,
      workflows: bundle.data.workflows,
      executions: bundle.data.executions ?? [],
      settings: bundle.data.settings,
    }
  }
  const workflow = workflowSchema.safeParse(value)
  if (workflow.success) {
    return { ok: true, workflows: [workflow.data], executions: [] }
  }
  const issue = bundle.error.issues[0]
  return {
    ok: false,
    message: issue
      ? `${issue.path.join(".") || "file"}: ${issue.message}`
      : "This file is not an AgentFlow export.",
  }
}
