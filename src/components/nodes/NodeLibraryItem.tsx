"use client"

import { NodeTypeIcon, nodeAccentStyle } from "@/components/nodes/NodeTypeIcon"
import { NODE_CATALOG } from "@/lib/node-catalog"
import type { NodeType } from "@/lib/schemas/workflow"

export function NodeLibraryItem({
  type,
  onAdd,
}: {
  type: NodeType
  onAdd: (type: NodeType) => void
}) {
  const meta = NODE_CATALOG[type]
  return (
    <button
      type="button"
      data-testid={`library-${type}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("application/agentflow-node", type)
        event.dataTransfer.effectAllowed = "move"
      }}
      onClick={() => onAdd(type)}
      className="flex w-full items-start gap-2 rounded-md border border-transparent px-2 py-2 text-left hover:border-border hover:bg-surface-hover"
      style={nodeAccentStyle(type)}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-sm" style={{ background: "var(--node-icon-bg)" }}>
        <NodeTypeIcon type={type} />
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] leading-5 font-semibold">{meta.title}</span>
        <span className="block text-[12px] leading-4 text-foreground-secondary">{meta.description}</span>
      </span>
    </button>
  )
}
