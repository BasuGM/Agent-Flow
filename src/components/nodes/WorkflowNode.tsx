import { nodeAccentStyle, NodeTypeIcon } from "@/components/nodes/NodeTypeIcon"
import { StatusIcon, type StatusName } from "@/components/ui/states"
import { NODE_CATALOG, nodeSummary } from "@/lib/node-catalog"
import { formatDuration } from "@/lib/format"
import type { NodeData } from "@/lib/schemas/workflow"
import { cn } from "cn"

export function WorkflowNodeView({
  data,
  selected,
  status,
  durationMs,
}: {
  data: NodeData
  selected: boolean
  status: StatusName
  durationMs?: number
}) {
  const meta = NODE_CATALOG[data.type]
  return (
    <div
      className={cn(
        "relative box-border w-[240px] min-h-[76px] rounded-md border bg-surface px-3 py-3 shadow-[var(--elevation-1)] transition-shadow duration-[var(--motion-fast)] hover:shadow-[var(--elevation-2)]",
        status === "failed" && "border-destructive",
        status === "running" && "border-primary",
        status === "skipped" && "border-dashed opacity-60",
        status !== "failed" && status !== "running" && "border-border",
      )}
      style={nodeAccentStyle(data.type)}
    >
      {selected ? <span className="pointer-events-none absolute inset-0 rounded-md border-2 border-primary" /> : null}
      <div className="flex items-start gap-2">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-sm"
          style={{ background: "var(--node-icon-bg)" }}
        >
          <NodeTypeIcon type={data.type} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[14px] leading-5 font-semibold">{meta.title}</p>
            <StatusIcon status={status} />
          </div>
          <p className="truncate text-[12px] leading-4 text-foreground-secondary">{nodeSummary(data)}</p>
          {durationMs !== undefined && status === "completed" ? (
            <p className="mt-1 text-[12px] leading-4 text-foreground-muted tabular">{formatDuration(durationMs)}</p>
          ) : null}
          {data.type === "condition" ? (
            <p className="mt-1 flex justify-end gap-3 text-[11px] leading-4 text-foreground-muted">
              <span>True</span>
              <span>False</span>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
