import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Status pills. Soft tint + strong text (all pairs pass 4.5:1).
// Always pair the color with a word, and an icon where it helps:
// color alone must never carry the meaning.
const badgeVariants = cva(
  "inline-flex h-24 w-fit shrink-0 items-center gap-4 rounded-full px-10 text-13 font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-16",
  {
    variants: {
      variant: {
        neutral: "bg-surface-high text-foreground",
        brand: "bg-primary-soft text-primary-strong",
        success: "bg-success-soft text-success-strong",
        warning: "bg-warning-soft text-warning-strong",
        danger: "bg-danger-soft text-danger-strong",
        info: "bg-info-soft text-info-strong",
        outline: "border border-border text-foreground",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
