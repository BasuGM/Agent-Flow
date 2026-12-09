import type { AppSettings, NodeType, WorkflowDocument, WorkflowNode } from "@/lib/schemas/workflow"
import { createNodeData, defaultSettings } from "@/lib/schemas/workflow"

export function createBlankWorkflow(name = "Untitled workflow"): WorkflowDocument {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name,
    schemaVersion: 1,
    nodes: [],
    edges: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function createWorkflowNode(
  type: NodeType,
  position: { x: number; y: number },
  settings: Pick<AppSettings, "defaultModel" | "temperature" | "maxOutputTokens"> = defaultSettings,
): WorkflowNode {
  return {
    id: crypto.randomUUID(),
    type,
    position,
    data: createNodeData(type, settings),
  }
}

export function duplicateWorkflow(workflow: WorkflowDocument): WorkflowDocument {
  const map = new Map(workflow.nodes.map((node) => [node.id, crypto.randomUUID()]))
  const now = new Date().toISOString()
  return {
    ...structuredClone(workflow),
    id: crypto.randomUUID(),
    name: `Copy of ${workflow.name}`,
    nodes: workflow.nodes.map((node) => ({ ...node, id: map.get(node.id) ?? node.id })),
    edges: workflow.edges.map((edge) => ({
      ...edge,
      id: crypto.randomUUID(),
      source: map.get(edge.source) ?? edge.source,
      target: map.get(edge.target) ?? edge.target,
    })),
    createdAt: now,
    updatedAt: now,
  }
}
