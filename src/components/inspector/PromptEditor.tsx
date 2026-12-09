"use client"

import { useRef } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

export function PromptEditor({
  id,
  label,
  value,
  onChange,
  onFocus,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onFocus?: () => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const parts = value.split(/(\{\{\s*input\s*\}\})/g)

  function insertVariable() {
    const element = ref.current
    const start = element?.selectionStart ?? value.length
    const end = element?.selectionEnd ?? value.length
    const next = `${value.slice(0, start)}{{input}}${value.slice(end)}`
    onChange(next)
    requestAnimationFrame(() => {
      element?.focus()
      const cursor = start + "{{input}}".length
      element?.setSelectionRange(cursor, cursor)
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12px] leading-4 font-medium tracking-[0.01em]">
          {label}
        </label>
        <Button type="button" variant="ghost" size="sm" onClick={insertVariable}>
          Insert {"{{input}}"}
        </Button>
      </div>
      <Textarea
        ref={ref}
        id={id}
        value={value}
        onFocus={onFocus}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        className="min-h-[140px] font-mono text-[13px] leading-5"
      />
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 font-mono text-[12px] leading-4 text-foreground-secondary">
          {parts.map((part, index) =>
            /^\{\{\s*input\s*\}\}$/.test(part) ? (
              <mark key={index} className="rounded-xs bg-primary-subtle px-0.5 text-primary">
                {part}
              </mark>
            ) : (
              <span key={index}>{part}</span>
            ),
          )}
        </p>
        <span className="shrink-0 text-[12px] leading-4 text-foreground-muted tabular">{value.length}</span>
      </div>
    </div>
  )
}
