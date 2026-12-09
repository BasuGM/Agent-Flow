"use client"

import * as React from "react"
import { cn } from "cn"

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-[12px] leading-4 font-medium tracking-[0.01em] text-foreground select-none",
        className
      )}
      {...props}
    />
  )
}

export { Label }
