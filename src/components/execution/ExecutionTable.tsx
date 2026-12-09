"use client"

import { formatDateTime, formatDuration } from "@/lib/format"
import type { ExecutionRecord, RunStatus } from "@/lib/schemas/workflow"
import { StatusLabel, type StatusName } from "@/components/ui/states"

export function ExecutionTable({
  rows,
  onOpen,
}: {
  rows: ExecutionRecord[]
  onOpen: (record: ExecutionRecord) => void
}) {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface">
      <table className="w-full border-collapse text-left">
        <thead className="bg-surface-secondary text-[12px] leading-4 font-semibold">
          <tr>
            <th className="px-4 py-3 font-semibold">Workflow</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="hidden px-4 py-3 font-semibold md:table-cell">Started</th>
            <th className="px-4 py-3 font-semibold">Duration</th>
            <th className="hidden px-4 py-3 font-semibold lg:table-cell">Nodes</th>
            <th className="hidden px-4 py-3 font-semibold lg:table-cell">Model</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              data-testid="history-row"
              className="h-[52px] cursor-pointer border-t border-divider hover:bg-surface-hover"
              onClick={() => onOpen(row)}
            >
              <td className="px-4 py-3 text-[14px] font-medium">{row.workflowName}</td>
              <td className="px-4 py-3">
                <StatusLabel status={row.status as StatusName}>{labelFor(row.status)}</StatusLabel>
              </td>
              <td className="hidden px-4 py-3 text-[13px] text-foreground-secondary tabular md:table-cell">
                {formatDateTime(row.startedAt)}
              </td>
              <td className="px-4 py-3 text-[13px] tabular">{formatDuration(row.durationMs)}</td>
              <td className="hidden px-4 py-3 text-[13px] tabular lg:table-cell">{row.nodeCount}</td>
              <td className="hidden px-4 py-3 text-[13px] text-foreground-secondary lg:table-cell">
                {row.mode === "demo" ? "Demo" : row.model ?? "Local"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function labelFor(status: RunStatus): string {
  if (status === "interrupted") return "Interrupted"
  return status.charAt(0).toUpperCase() + status.slice(1)
}
