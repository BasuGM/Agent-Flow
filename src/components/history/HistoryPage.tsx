"use client"

import { useMemo, useState } from "react"
import { History } from "lucide-react"
import { PageContainer } from "@/components/layout/PageContainer"
import { SectionCard } from "@/components/dashboard/cards"
import { ExecutionTable } from "@/components/execution/ExecutionTable"
import { ExecutionTimeline } from "@/components/execution/ExecutionTimeline"
import { OutputViewer } from "@/components/inspector/OutputViewer"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/states"
import { startWorkflowRun } from "@/lib/run-workflow"
import type { ExecutionRecord, RunStatus } from "@/lib/schemas/workflow"
import { useExecutionStore } from "@/stores/execution-store"
import { useWorkflowStore } from "@/stores/workflow-store"

export function HistoryPage() {
  const executions = useExecutionStore((state) => state.executions)
  const workflows = useWorkflowStore((state) => state.workflows)
  const [workflowId, setWorkflowId] = useState("all")
  const [status, setStatus] = useState<"all" | RunStatus>("all")
  const [selected, setSelected] = useState<ExecutionRecord | null>(null)
  const rows = useMemo(
    () =>
      executions.filter((execution) => {
        if (workflowId !== "all" && execution.workflowId !== workflowId) return false
        if (status !== "all" && execution.status !== status) return false
        return true
      }),
    [executions, status, workflowId],
  )
  const active = selected ? executions.find((item) => item.id === selected.id) ?? selected : null
  const workflow = workflows.find((item) => item.id === active?.workflowId)

  return (
    <PageContainer>
      <SectionCard
        title="Execution history"
        description="Runs stay in this browser. A reload marks an unfinished run as interrupted."
        action={
          <div className="flex gap-2">
            <select
              aria-label="Filter by workflow"
              className="h-9 rounded-sm border border-input bg-surface px-2 text-[13px]"
              value={workflowId}
              onChange={(event) => setWorkflowId(event.target.value)}
            >
              <option value="all">All workflows</option>
              {[...new Set(executions.map((item) => item.workflowId))].map((id) => (
                <option key={id} value={id}>
                  {executions.find((item) => item.workflowId === id)?.workflowName ?? id}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              className="h-9 rounded-sm border border-input bg-surface px-2 text-[13px]"
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
            >
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
              <option value="interrupted">Interrupted</option>
              <option value="running">Running</option>
            </select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={History} title="No executions yet" description="Run a workflow in demo mode and the result will show up here." />
        ) : (
          <ExecutionTable rows={rows} onOpen={setSelected} />
        )}
      </SectionCard>
      {active ? (
        <SectionCard
          title={active.workflowName}
          description={`${active.mode === "demo" ? "Demo" : "Local"} · ${active.model ?? "No model"}`}
          action={
            workflow && active.status === "failed" ? (
              <Button type="button" onClick={() => void startWorkflowRun(workflow, active.mode)}>
                Retry
              </Button>
            ) : null
          }
        >
          {active.error ? <p className="mb-3 text-[13px] leading-[18px] text-destructive">{active.error}</p> : null}
          {active.finalOutput ? (
            <div data-testid="execution-output" className="mb-4">
              <OutputViewer text={active.finalOutput} format="text" simulated={active.mode === "demo"} />
            </div>
          ) : null}
          <ExecutionTimeline record={active} workflow={workflow} />
        </SectionCard>
      ) : null}
    </PageContainer>
  )
}
