"use client"

import { Copy, Trash2 } from "lucide-react"
import { PromptEditor } from "@/components/inspector/PromptEditor"
import { OutputViewer } from "@/components/inspector/OutputViewer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { StatusLabel, type StatusName } from "@/components/ui/states"
import { Switch } from "@/components/ui/switch"
import { KNOWN_MODELS, NODE_CATALOG, OPERATOR_LABELS, TRANSFORM_LABELS } from "@/lib/node-catalog"
import { formatDuration } from "@/lib/format"
import type { NodeData, NodeResult, WorkflowNode } from "@/lib/schemas/workflow"
import type { OllamaModel } from "@/lib/ollama/client"

const selectClass =
  "h-10 w-full rounded-sm border border-input bg-surface px-3 text-[14px] leading-5 outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"

export function NodeInspector({
  node,
  result,
  models,
  onChange,
  onFocus,
  onDuplicate,
  onDelete,
}: {
  node: WorkflowNode | null
  result?: NodeResult
  models: OllamaModel[]
  onChange: (data: NodeData) => void
  onFocus: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  if (!node) {
    return (
      <div className="p-4 text-[13px] leading-[18px] text-foreground-secondary">
        Select a node to edit its configuration, inputs, and output.
      </div>
    )
  }
  const data = node.data
  const modelOptions = modelChoices(models, data.type === "aiModel" ? data.model : undefined)
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[16px] leading-6 font-semibold">{NODE_CATALOG[data.type].title}</h2>
          <p className="text-[13px] leading-[18px] text-foreground-secondary">{NODE_CATALOG[data.type].description}</p>
        </div>
        <StatusLabel status={(result?.status ?? "idle") as StatusName} />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onDuplicate}>
          <Copy className="size-4" strokeWidth={1.75} />
          Duplicate
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDelete}>
          <Trash2 className="size-4" strokeWidth={1.75} />
          Delete
        </Button>
      </div>
      <NodeFields data={data} models={modelOptions} onChange={onChange} onFocus={onFocus} />
      <ExecutionDetails result={result} format={data.type === "output" ? data.format : "text"} />
    </div>
  )
}

function NodeFields({
  data,
  models,
  onChange,
  onFocus,
}: {
  data: NodeData
  models: string[]
  onChange: (data: NodeData) => void
  onFocus: () => void
}) {
  if (data.type === "textInput") {
    return (
      <div className="flex flex-col gap-4">
        <Field label="Label">
          <Input value={data.label} onFocus={onFocus} onChange={(event) => onChange({ ...data, label: event.target.value })} />
        </Field>
        <Field label="Text">
          {data.multiline ? (
            <Textarea value={data.text} onFocus={onFocus} onChange={(event) => onChange({ ...data, text: event.target.value })} />
          ) : (
            <Input value={data.text} onFocus={onFocus} onChange={(event) => onChange({ ...data, text: event.target.value })} />
          )}
        </Field>
        <label className="flex items-center justify-between gap-3 text-[14px]">
          Multiline
          <Switch checked={data.multiline} onCheckedChange={(checked) => onChange({ ...data, multiline: checked })} />
        </label>
      </div>
    )
  }
  if (data.type === "promptTemplate") {
    return <PromptEditor id="prompt-template" label="Template" value={data.template} onFocus={onFocus} onChange={(template) => onChange({ ...data, template })} />
  }
  if (data.type === "aiModel") {
    return (
      <div className="flex flex-col gap-4">
        <Field label="Model">
          <select className={selectClass} value={data.model} onFocus={onFocus} onChange={(event) => onChange({ ...data, model: event.target.value })}>
            {models.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </Field>
        <Field label="System instructions">
          <Textarea id="ai-system" value={data.system} onFocus={onFocus} onChange={(event) => onChange({ ...data, system: event.target.value })} />
        </Field>
        <PromptEditor id="ai-prompt" label="User prompt" value={data.prompt} onFocus={onFocus} onChange={(prompt) => onChange({ ...data, prompt })} />
        <Field label="Temperature">
          <Input
            type="number"
            min={0}
            max={2}
            step={0.1}
            value={data.temperature}
            onFocus={onFocus}
            onChange={(event) => onChange({ ...data, temperature: clamp(Number(event.target.value), 0, 2, data.temperature) })}
          />
        </Field>
        <Field label="Maximum output tokens">
          <Input
            type="number"
            min={1}
            max={4096}
            step={1}
            value={data.maxTokens}
            onFocus={onFocus}
            onChange={(event) => onChange({ ...data, maxTokens: clamp(Math.round(Number(event.target.value)), 1, 4096, data.maxTokens) })}
          />
        </Field>
      </div>
    )
  }
  if (data.type === "condition") {
    return (
      <div className="flex flex-col gap-4">
        <Field label="Condition">
          <select
            className={selectClass}
            value={data.operator}
            onFocus={onFocus}
            onChange={(event) => onChange({ ...data, operator: event.target.value as typeof data.operator })}
          >
            {Object.entries(OPERATOR_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        {data.operator !== "isEmpty" && data.operator !== "isNotEmpty" ? (
          <Field label="Value">
            <Input value={data.value} onFocus={onFocus} onChange={(event) => onChange({ ...data, value: event.target.value })} />
          </Field>
        ) : null}
      </div>
    )
  }
  if (data.type === "textTransform") {
    return (
      <div className="flex flex-col gap-4">
        <Field label="Operation">
          <select
            className={selectClass}
            value={data.operation}
            onFocus={onFocus}
            onChange={(event) => onChange({ ...data, operation: event.target.value as typeof data.operation })}
          >
            {Object.entries(TRANSFORM_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        {data.operation === "replace" ? (
          <>
            <Field label="Find">
              <Input value={data.find} onFocus={onFocus} onChange={(event) => onChange({ ...data, find: event.target.value })} />
            </Field>
            <Field label="Replace with">
              <Input value={data.replace} onFocus={onFocus} onChange={(event) => onChange({ ...data, replace: event.target.value })} />
            </Field>
          </>
        ) : null}
        {data.operation === "extract" ? (
          <Field label="Pattern">
            <Input value={data.pattern} onFocus={onFocus} onChange={(event) => onChange({ ...data, pattern: event.target.value })} />
          </Field>
        ) : null}
        {data.operation === "combine" ? (
          <Field label="Additional text">
            <Textarea value={data.replace} onFocus={onFocus} onChange={(event) => onChange({ ...data, replace: event.target.value })} />
          </Field>
        ) : null}
      </div>
    )
  }
  return (
    <Field label="Format">
      <select
        className={selectClass}
        value={data.format}
        onFocus={onFocus}
        onChange={(event) => onChange({ ...data, format: event.target.value as typeof data.format })}
      >
        <option value="text">Plain text</option>
        <option value="markdown">Markdown</option>
        <option value="json">JSON</option>
      </select>
    </Field>
  )
}

function ExecutionDetails({ result, format }: { result?: NodeResult; format: "text" | "markdown" | "json" }) {
  if (!result || (result.status === "idle" && !result.output && !result.error)) return null
  const tokens = result.tokenUsage
  return (
    <div className="flex flex-col gap-3 border-t border-divider pt-4">
      <h3 className="text-[14px] leading-5 font-semibold">Execution</h3>
      <dl className="grid grid-cols-2 gap-2 text-[12px] leading-4">
        <div>
          <dt className="text-foreground-muted">Duration</dt>
          <dd className="tabular font-medium">{formatDuration(result.durationMs)}</dd>
        </div>
        <div>
          <dt className="text-foreground-muted">Tokens</dt>
          <dd className="tabular font-medium">
            {tokens ? `${tokens.prompt ?? 0} / ${tokens.completion ?? 0}` : "—"}
          </dd>
        </div>
      </dl>
      {result.error ? <p className="text-[13px] leading-[18px] text-destructive">{result.error}</p> : null}
      {result.output ? <OutputViewer text={result.output} format={format} simulated={result.simulated} /> : null}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] leading-4 font-medium tracking-[0.01em]">
      {label}
      {children}
    </label>
  )
}

function modelChoices(models: OllamaModel[], current?: string): string[] {
  const names = new Set<string>(KNOWN_MODELS.map((model) => model.id))
  for (const model of models) names.add(model.name)
  if (current) names.add(current)
  return [...names]
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (Number.isNaN(value)) return fallback
  return Math.min(max, Math.max(min, value))
}
