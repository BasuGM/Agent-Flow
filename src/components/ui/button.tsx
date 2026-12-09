import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { LoaderCircle } from "lucide-react"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-semibold whitespace-nowrap transition-colors duration-[var(--motion-normal)] ease-[var(--ease-standard)] outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-[0.45] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-foreground-inverse hover:bg-primary-hover active:bg-primary-active",
        secondary:
          "border-primary bg-transparent text-primary hover:bg-primary-subtle",
        outline:
          "border-primary bg-transparent text-primary hover:bg-primary-subtle",
        ghost:
          "bg-transparent text-foreground-secondary hover:bg-surface-hover hover:text-foreground",
        destructive:
          "bg-destructive text-white hover:opacity-90 dark:text-foreground-inverse",
        link: "h-auto rounded-none px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-5 text-[14px] leading-5",
        xs: "h-7 px-3 text-[12px] leading-4",
        sm: "h-7 px-3 text-[13px] leading-[18px]",
        lg: "h-11 px-5 text-[14px] leading-5",
        icon: "size-9 p-0",
        "icon-xs": "size-7 p-0",
        "icon-sm": "size-7 p-0",
        "icon-lg": "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" strokeWidth={1.75} />
      ) : null}
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
