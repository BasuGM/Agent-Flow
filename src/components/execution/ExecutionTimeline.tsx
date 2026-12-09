import { NODE_CATALOG } from "@/lib/node-catalog"
import { formatDuration } from "@/lib/format"
import type { ExecutionRecord, WorkflowDocument } from "@/lib/schemas/workflow"
import { StatusLabel, type StatusName } from "@/components/ui/states"
import { OutputViewer } from "@/components/inspector/OutputViewer"

export function ExecutionTimeline({
  record,
  workflow,
}: {
  record: ExecutionRecord
  workflow?: WorkflowDocument
}) {
  const nodes = workflow?.nodes ?? []
  const ordered = nodes.length
    ? nodes.filter((node) => record.nodeResults[node.id])
    : Object.values(record.nodeResults).map((result) => ({
        id: result.nodeId,
        type: "output" as const,
        data: { type: "output" as const, format: "text" as const },
      }))
  return (
    <ol className="flex flex-col gap-3">
      {ordered.map((node) => {
        const result = record.nodeResults[node.id]
        if (!result) return null
        const format = node.data.type === "output" ? node.data.format : "text"
        return (
          <li key={node.id} className="rounded-md border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] leading-5 font-semibold">
                {"type" in node && node.type in NODE_CATALOG ? NODE_CATALOG[node.type].title : "Node"}
              </p>
              <StatusLabel status={result.status as StatusName} />
            </div>
            <p className="mt-1 text-[12px] leading-4 text-foreground-muted tabular">{formatDuration(result.durationMs)}</p>
            {result.error ? <p className="mt-2 text-[13px] leading-[18px] text-destructive">{result.error}</p> : null}
            {result.output ? (
              <div className="mt-2">
                <OutputViewer text={result.output} format={format} simulated={result.simulated} />
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
