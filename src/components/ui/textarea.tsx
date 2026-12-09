import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full resize-y rounded-sm border border-input bg-surface px-3 py-3 text-[14px] leading-5 text-foreground outline-none placeholder:text-foreground-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-[0.45] aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
