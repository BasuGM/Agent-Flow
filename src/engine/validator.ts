import { NODE_CATALOG } from "@/lib/node-catalog"
import type { WorkflowDocument, WorkflowEdge, WorkflowNode } from "@/lib/schemas/workflow"

export interface ValidationIssue {
  code:
    | "text-input"
    | "cycle"
    | "connection"
    | "merge"
    | "disconnected"
    | "output"
    | "dead-end"
  message: string
  nodeId?: string
}

export interface ConnectionDraft {
  source: string
  target: string
  sourceHandle?: string | null
}

function title(node: WorkflowNode | undefined, fallback: string): string {
  if (!node) return fallback
  return NODE_CATALOG[node.type].title
}

export function validateWorkflow(workflow: Pick<WorkflowDocument, "nodes" | "edges">): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const nodes = new Map(workflow.nodes.map((node) => [node.id, node]))
  const textInputs = workflow.nodes.filter((node) => node.type === "textInput")

  if (textInputs.length !== 1) {
    issues.push({
      code: "text-input",
      message:
        textInputs.length === 0
          ? "Add one Text Input node to start the workflow."
          : "Use exactly one Text Input node.",
    })
  }

  const indegree = new Map<string, number>()
  for (const edge of workflow.edges) {
    const source = nodes.get(edge.source)
    const target = nodes.get(edge.target)
    if (!source || !target || edge.source === edge.target) {
      issues.push({
        code: "connection",
        message: "A connection is missing an endpoint or points at itself.",
      })
      continue
    }
    if (target.type === "textInput") {
      issues.push({
        code: "connection",
        message: "Text Input cannot receive a connection.",
        nodeId: target.id,
      })
    }
    if (source.type === "output") {
      issues.push({
        code: "connection",
        message: "Output nodes cannot send a connection.",
        nodeId: source.id,
      })
    }
    if (source.type === "condition") {
      if (edge.sourceHandle !== "true" && edge.sourceHandle !== "false") {
        issues.push({
          code: "connection",
          message: "Condition connections must use the true or false output.",
          nodeId: source.id,
        })
      }
    } else if (edge.sourceHandle === "true" || edge.sourceHandle === "false") {
      issues.push({
        code: "connection",
        message: `${title(source, "This node")} cannot use a branch connection.`,
        nodeId: source.id,
      })
    }
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1)
  }

  for (const [nodeId, count] of indegree) {
    if (count > 1) {
      issues.push({
        code: "merge",
        message: `${title(nodes.get(nodeId), "A node")} has more than one incoming connection.`,
        nodeId,
      })
    }
  }

  if (hasCycle(workflow.nodes, workflow.edges)) {
    issues.push({
      code: "cycle",
      message: "This workflow contains a circular connection.",
    })
  }

  if (textInputs.length === 1) {
    const start = textInputs[0]
    const reachable = reachableIds(start.id, workflow.edges)
    for (const node of workflow.nodes) {
      if (!reachable.has(node.id)) {
        issues.push({
          code: "disconnected",
          message: `${title(node, "A node")} is not connected to the Text Input.`,
          nodeId: node.id,
        })
      }
    }
    const reachableOutputs = workflow.nodes.filter(
      (node) => node.type === "output" && reachable.has(node.id),
    )
    if (reachableOutputs.length === 0) {
      issues.push({
        code: "output",
        message: "Connect the workflow to at least one Output node.",
      })
    }
    for (const nodeId of reachable) {
      const node = nodes.get(nodeId)
      if (!node || node.type === "output") continue
      const outgoing = workflow.edges.filter((edge) => edge.source === nodeId)
      if (outgoing.length === 0) {
        issues.push({
          code: "dead-end",
          message: `${title(node, "A node")} needs a path to an Output node.`,
          nodeId,
        })
      }
    }
  }

  return issues
}

export function canConnect(
  workflow: Pick<WorkflowDocument, "nodes" | "edges">,
  connection: ConnectionDraft,
): boolean {
  if (!connection.source || !connection.target || connection.source === connection.target) return false
  const source = workflow.nodes.find((node) => node.id === connection.source)
  const target = workflow.nodes.find((node) => node.id === connection.target)
  if (!source || !target) return false
  if (target.type === "textInput" || source.type === "output") return false
  if (source.type === "condition") {
    if (connection.sourceHandle !== "true" && connection.sourceHandle !== "false") return false
  } else if (connection.sourceHandle === "true" || connection.sourceHandle === "false") {
    return false
  }
  const incoming = workflow.edges.filter((edge) => edge.target === connection.target)
  if (incoming.length > 0) return false
  const sourceHandle =
    connection.sourceHandle === "true" || connection.sourceHandle === "false" ? connection.sourceHandle : null
  const nextEdges: WorkflowEdge[] = [
    ...workflow.edges,
    {
      id: "draft",
      source: connection.source,
      target: connection.target,
      sourceHandle,
    },
  ]
  return !hasCycle(workflow.nodes, nextEdges)
}

export function reachableIds(startId: string, edges: WorkflowEdge[]): Set<string> {
  const adjacent = adjacency(edges)
  const seen = new Set<string>()
  const stack = [startId]
  while (stack.length > 0) {
    const id = stack.pop()
    if (!id || seen.has(id)) continue
    seen.add(id)
    for (const next of adjacent.get(id) ?? []) stack.push(next)
  }
  return seen
}

export function hasCycle(nodes: WorkflowNode[], edges: WorkflowEdge[]): boolean {
  const adjacent = adjacency(edges)
  const color = new Map<string, 0 | 1 | 2>()
  const visit = (id: string): boolean => {
    color.set(id, 1)
    for (const next of adjacent.get(id) ?? []) {
      const state = color.get(next) ?? 0
      if (state === 1) return true
      if (state === 0 && visit(next)) return true
    }
    color.set(id, 2)
    return false
  }
  return nodes.some((node) => (color.get(node.id) ?? 0) === 0 && visit(node.id))
}

function adjacency(edges: WorkflowEdge[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const edge of edges) {
    const list = map.get(edge.source) ?? []
    list.push(edge.target)
    map.set(edge.source, list)
  }
  return map
}
