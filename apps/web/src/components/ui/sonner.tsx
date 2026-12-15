import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react"

// Short, low-priority feedback ("Unit saved"). Dark inverse surface so it
// stands apart from the light page. Anything the user must act on goes in an
// Alert or a Dialog instead.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-center"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-20 text-brand-300" />,
        info: <InfoIcon className="size-20 text-info-soft" />,
        warning: <TriangleAlertIcon className="size-20 text-warning-soft" />,
        error: <OctagonXIcon className="size-20 text-danger-soft" />,
        loading: <Loader2Icon className="size-20 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--color-neutral-950)",
          "--normal-text": "#ffffff",
          "--normal-border": "transparent",
          "--border-radius": "17px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "!shadow-float !text-16 !font-sans !gap-10 !p-17",
          description: "!text-neutral-300 !text-13",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
