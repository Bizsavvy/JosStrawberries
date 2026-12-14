import * as React from "react"
import { cn } from "@/lib/utils"

// 16px text stops iOS from zooming in on focus. Height 10 + 24 + 10 = 44.
const fieldClasses =
  "w-full min-w-0 rounded-10 border border-input bg-field px-10 text-16 text-foreground transition-colors outline-none placeholder:text-neutral-600 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-surface disabled:text-muted-foreground aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/30"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        "h-44 file:mr-10 file:border-0 file:bg-transparent file:font-medium",
        className
      )}
      {...props}
    />
  )
}

export { Input, fieldClasses }
