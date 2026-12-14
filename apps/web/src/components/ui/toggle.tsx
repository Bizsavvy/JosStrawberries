import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Toggle as TogglePrimitive } from "radix-ui"

// Selected state never relies on color alone: it also gets a 3:1 outline
// and a heavier weight.
const toggleVariants = cva(
  "group/toggle inline-flex items-center justify-center gap-6 font-medium whitespace-nowrap transition-colors outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-20",
  {
    variants: {
      variant: {
        // Filter chip
        chip: "rounded-full border border-border bg-field text-foreground hover:bg-surface data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:font-semibold data-[state=on]:text-primary-strong",
        // Segment inside a segmented control (see ToggleGroup)
        segment:
          "rounded-6 text-muted-foreground hover:text-foreground data-[state=on]:bg-field data-[state=on]:font-semibold data-[state=on]:text-foreground data-[state=on]:ring-1 data-[state=on]:ring-input",
        ghost:
          "rounded-10 text-foreground hover:bg-surface-high data-[state=on]:bg-surface-high data-[state=on]:font-semibold",
      },
      size: {
        default: "h-44 px-17 text-16",
        sm: "h-32 px-10 text-13 [&_svg:not([class*='size-'])]:size-16",
        // A segment fills a 44px control that has 4px padding.
        segment: "h-36 flex-1 px-10 text-16",
      },
    },
    defaultVariants: {
      variant: "chip",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "chip",
  size = "default",
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
