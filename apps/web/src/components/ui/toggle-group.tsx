import * as React from "react"
import { type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"

import { toggleVariants } from "@/components/ui/toggle"

type Variant = VariantProps<typeof toggleVariants>

const ToggleGroupContext = React.createContext<Variant>({
  variant: "chip",
  size: "default",
})

// variant "segment" draws a segmented control: a 44px track with
// equal-width segments. variant "chip" draws a wrapping row of chips.
function ToggleGroup({
  className,
  variant = "chip",
  size,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> & Variant) {
  const resolvedSize = size ?? (variant === "segment" ? "segment" : "default")
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      className={cn(
        variant === "segment"
          ? "flex h-44 w-full items-center gap-4 rounded-10 bg-surface-high p-4"
          : "flex flex-wrap items-center gap-6",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size: resolvedSize }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  const context = React.useContext(ToggleGroupContext)

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        toggleVariants({ variant: context.variant, size: context.size }),
        className
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
