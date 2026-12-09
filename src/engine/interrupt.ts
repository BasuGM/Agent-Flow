import type { ExecutionRecord } from "@/lib/schemas/workflow"

export function interruptStaleRuns(records: ExecutionRecord[], finishedAt: string): ExecutionRecord[] {
  const finishedMs = Date.parse(finishedAt)
  return records.map((record) => {
    if (record.status !== "running") return record
    const startedMs = Date.parse(record.startedAt)
    return {
      ...record,
      status: "interrupted",
      finishedAt,
      durationMs:
        Number.isFinite(startedMs) && Number.isFinite(finishedMs)
          ? Math.max(0, finishedMs - startedMs)
          : record.durationMs,
      error: "This session ended before the run finished.",
    }
  })
}
