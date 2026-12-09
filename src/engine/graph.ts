import { reachableIds } from "@/engine/validator"
import type { WorkflowDocument, WorkflowNode } from "@/lib/schemas/workflow"

export function executionOrder(workflow: Pick<WorkflowDocument, "nodes" | "edges">): WorkflowNode[] {
  const start = workflow.nodes.find((node) => node.type === "textInput")
  if (!start) return []
  const reachable = reachableIds(start.id, workflow.edges)
  const indegree = new Map<string, number>()
  for (const node of workflow.nodes) {
    if (reachable.has(node.id)) indegree.set(node.id, 0)
  }
  for (const edge of workflow.edges) {
    if (reachable.has(edge.source) && reachable.has(edge.target)) {
      indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1)
    }
  }
  const queue = [...indegree.entries()].filter(([, count]) => count === 0).map(([id]) => id)
  const ordered: WorkflowNode[] = []
  const byId = new Map(workflow.nodes.map((node) => [node.id, node]))
  while (queue.length > 0) {
    const id = queue.shift()
    if (!id) break
    const node = byId.get(id)
    if (node) ordered.push(node)
    for (const edge of workflow.edges.filter((item) => item.source === id)) {
      if (!indegree.has(edge.target)) continue
      const next = (indegree.get(edge.target) ?? 1) - 1
      indegree.set(edge.target, next)
      if (next === 0) queue.push(edge.target)
    }
  }
  return ordered
}
