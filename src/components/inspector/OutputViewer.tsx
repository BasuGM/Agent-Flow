"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { renderMarkdown } from "@/lib/markdown"
import type { OutputFormat } from "@/lib/schemas/workflow"

export function OutputViewer({
  text,
  format,
  simulated = false,
}: {
  text: string
  format: OutputFormat
  simulated?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const display = format === "json" ? prettyJson(text) : text

  async function copy() {
    await navigator.clipboard.writeText(display)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  function download() {
    const blob = new Blob([display], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "agentflow-output.txt"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-2">
      {simulated ? (
        <p className="text-[12px] leading-4 font-medium text-warning">Simulated response. This is not model output.</p>
      ) : null}
      {format === "markdown" ? (
        <div
          className="af-markdown max-h-80 overflow-auto rounded-sm border border-border bg-surface-secondary p-3 text-[14px] leading-5"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(display) }}
        />
      ) : (
        <pre className="max-h-80 overflow-auto rounded-sm border border-border bg-surface-secondary p-3 font-mono text-[13px] leading-5 whitespace-pre-wrap">
          {display || "No output yet."}
        </pre>
      )}
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={download}>
          Download
        </Button>
      </div>
    </div>
  )
}

function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}
