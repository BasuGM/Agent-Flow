"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

export function NavigationItem({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href?: string
  label: string
  icon: LucideIcon
  active: boolean
  onClick?: () => void
}) {
  const className = cn(
    "flex h-14 min-w-14 flex-col items-center justify-center gap-0.5 border-b-2 px-2 text-[12px] leading-4 font-medium transition-colors duration-[var(--motion-fast)] sm:min-w-16 sm:px-3",
    active
      ? "border-foreground text-foreground"
      : "border-transparent text-foreground-secondary hover:bg-surface-hover hover:text-foreground",
  )
  const content = (
    <>
      <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
      <span className="max-sm:sr-only">{label}</span>
    </>
  )
  if (onClick || !href) {
    return (
      <button type="button" className={className} aria-current={active ? "page" : undefined} onClick={onClick}>
        {content}
      </button>
    )
  }
  return (
    <Link href={href} className={className} aria-current={active ? "page" : undefined}>
      {content}
    </Link>
  )
}
