"use client"

import { LocateFixed, Map, Minus, Plus, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

export function CanvasToolbar({
  minimap,
  onZoomIn,
  onZoomOut,
  onFit,
  onReset,
  onToggleMinimap,
}: {
  minimap: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
  onReset: () => void
  onToggleMinimap: () => void
}) {
  return (
    <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1 rounded-md border border-border bg-surface p-1 shadow-[var(--elevation-1)]">
      <ToolbarButton label="Zoom in" onClick={onZoomIn} icon={Plus} />
      <ToolbarButton label="Zoom out" onClick={onZoomOut} icon={Minus} />
      <ToolbarButton label="Fit view" onClick={onFit} icon={LocateFixed} />
      <ToolbarButton label="Reset view" onClick={onReset} icon={RotateCcw} />
      <ToolbarButton label={minimap ? "Hide minimap" : "Show minimap"} pressed={minimap} onClick={onToggleMinimap} icon={Map} />
    </div>
  )
}

function ToolbarButton({
  label,
  onClick,
  icon: Icon,
  pressed,
}: {
  label: string
  onClick: () => void
  icon: typeof Plus
  pressed?: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className={pressed ? "bg-surface-selected text-foreground" : undefined}
    >
      <Icon className="size-4" strokeWidth={1.75} />
    </Button>
  )
}
