"use client"

import type { ReactNode } from "react"
import {
  Ban,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  LoaderCircle,
  SkipForward,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"

const STATUS_ICONS = {
  idle: Circle,
  queued: Clock,
  running: LoaderCircle,
  completed: CircleCheck,
  failed: CircleX,
  skipped: SkipForward,
  cancelled: Ban,
  interrupted: CircleAlert,
} as const

export type StatusName = keyof typeof STATUS_ICONS

const STATUS_CLASS: Record<StatusName, string> = {
  idle: "bg-surface-secondary text-foreground-muted",
  queued: "bg-surface-secondary text-foreground-secondary",
  running: "bg-primary-subtle text-primary",
  completed: "bg-success-subtle text-success",
  failed: "bg-destructive-subtle text-destructive",
  skipped: "bg-surface-secondary text-foreground-muted",
  cancelled: "bg-warning-subtle text-warning",
  interrupted: "bg-warning-subtle text-warning",
}

export function statusIcon(status: StatusName): LucideIcon {
  return STATUS_ICONS[status]
}

export function StatusIcon({ status, className }: { status: StatusName; className?: string }) {
  const Icon = STATUS_ICONS[status]
  return (
    <Icon
      className={cn("size-4", status === "running" && "animate-spin", className)}
      strokeWidth={1.75}
      aria-hidden
    />
  )
}

export function StatusLabel({ status, children }: { status: StatusName; children?: ReactNode }) {
  const label = children ?? status.charAt(0).toUpperCase() + status.slice(1)
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1 rounded-full px-2 text-[11px] leading-4 font-medium",
        STATUS_CLASS[status],
      )}
    >
      <StatusIcon status={status} className="size-3.5" />
      {label}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-border-strong px-4 py-6">
      <Icon className="size-10 text-foreground-muted" strokeWidth={1.75} aria-hidden />
      <div>
        <h3 className="text-[16px] leading-6 font-semibold">{title}</h3>
        <p className="mt-1 max-w-md text-[13px] leading-[18px] text-foreground-secondary">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-40 items-center gap-2 px-6 text-[14px] text-foreground-secondary" role="status">
      <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.75} aria-hidden />
      {label}
    </div>
  )
}

export function ErrorState({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-md border border-destructive bg-destructive-subtle px-4 py-3 text-destructive" role="alert">
      <p className="text-[14px] leading-5 font-semibold">{title}</p>
      <p className="mt-1 text-[13px] leading-[18px]">{message}</p>
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  onSubmit,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
  onSubmit?: () => void
}) {
  return (
    <form
      className="relative"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.()
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground-muted"
        strokeWidth={1.75}
        aria-hidden
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 rounded-sm pl-9"
      />
    </form>
  )
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  pending = false,
  onConfirm,
  onOpenChange,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  pending?: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-[16px] leading-6 font-semibold">{title}</DialogTitle>
          <DialogDescription className="text-[13px] leading-[18px] text-foreground-secondary">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="border-divider bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant={destructive ? "destructive" : "default"} loading={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
