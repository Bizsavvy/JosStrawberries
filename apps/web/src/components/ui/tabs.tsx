import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-17", className)}
      {...props}
    />
  )
}

// "segment": a 44px track, the active tab is a white capsule with a 3:1 outline.
// "line": text tabs with a 2px brand underline on the active tab.
const tabsListVariants = cva("group/tabs-list flex w-full items-center", {
  variants: {
    variant: {
      segment: "h-44 gap-4 rounded-10 bg-surface-high p-4",
      line: "h-44 gap-17 border-b border-border",
    },
  },
  defaultVariants: {
    variant: "segment",
  },
})

function TabsList({
  className,
  variant = "segment",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex items-center justify-center gap-6 text-16 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=active]:font-semibold data-[state=active]:text-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-20",
        "group-data-[variant=segment]/tabs-list:h-36 group-data-[variant=segment]/tabs-list:flex-1 group-data-[variant=segment]/tabs-list:rounded-6 group-data-[variant=segment]/tabs-list:data-[state=active]:bg-field group-data-[variant=segment]/tabs-list:data-[state=active]:ring-1 group-data-[variant=segment]/tabs-list:data-[state=active]:ring-input",
        "group-data-[variant=line]/tabs-list:h-full group-data-[variant=line]/tabs-list:after:absolute group-data-[variant=line]/tabs-list:after:inset-x-0 group-data-[variant=line]/tabs-list:after:-bottom-px group-data-[variant=line]/tabs-list:after:h-2 group-data-[variant=line]/tabs-list:data-[state=active]:after:bg-primary",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
