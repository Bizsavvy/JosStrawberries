import { cn } from "@/lib/utils";

/**
 * Text wordmark until a real logo exists: the letters JSG (DD-032).
 * Screen readers hear the full name.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center font-heading text-20 font-bold text-foreground', className)}>
      <span aria-hidden="true">JSG</span>
      <span className="sr-only">Jos Strawberries and Grains</span>
    </span>
  );
}
