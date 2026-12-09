import type { ReactNode } from "react"
import Link from "next/link"
import { Cpu } from "lucide-react"
import { cn } from "cn"

export function SectionCard({
  title,
  description,
  action,
  children,
  featured = false,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  featured?: boolean
  className?: string
}) {
  return (
    <section className={cn("rounded-md border border-border bg-surface", featured ? "p-6" : "p-4", className)}>
      <SectionHeader title={title} description={description} action={action} />
      {children}
    </section>
  )
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[16px] leading-6 font-semibold tracking-[-0.015em]">{title}</h2>
        {description ? <p className="mt-1 text-[13px] leading-[18px] text-foreground-secondary">{description}</p> : null}
      </div>
      {action}
    </header>
  )
}

export function MetricCard({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-md border border-border bg-surface px-4 py-3">
      <p className="text-[28px] leading-9 font-semibold tabular tracking-[-0.015em]">{value}</p>
      <p className="text-[12px] leading-4 text-foreground-secondary">{label}</p>
      {detail ? <p className="mt-1 text-[12px] leading-4 text-foreground-muted">{detail}</p> : null}
    </div>
  )
}

export function WorkspaceCard({
  name,
  online,
  model,
  workflows,
  executions,
  compact = false,
}: {
  name: string
  online: boolean
  model: string
  workflows: number
  executions: number
  compact?: boolean
}) {
  return (
    <section className="overflow-hidden rounded-md border border-border bg-surface">
      <div className={cn("bg-primary-subtle", compact ? "h-8" : "h-14")} />
      <div className={cn("px-4 pb-4", compact ? "-mt-4" : "-mt-6")}>
        <span className="grid size-12 place-items-center rounded-full border-2 border-surface bg-surface-secondary text-primary">
          <Cpu className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <h2 className="mt-2 text-[16px] leading-6 font-semibold">{name}</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-foreground-secondary">
          {online ? "Local AI connected" : "Local AI offline"} · {model}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-[12px] leading-4 text-foreground-muted">Workflows</dt>
            <dd className="text-[16px] leading-6 font-semibold tabular">{workflows}</dd>
          </div>
          <div>
            <dt className="text-[12px] leading-4 text-foreground-muted">Executions</dt>
            <dd className="text-[16px] leading-6 font-semibold tabular">{executions}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

export function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex h-9 items-center rounded-sm px-2 text-[14px] leading-5 font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
    >
      {label}
    </Link>
  )
}
