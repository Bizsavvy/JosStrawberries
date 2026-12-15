import { cn } from "@/lib/utils";

/**
 * Text wordmark until a real logo exists. The strawberry dot is the one
 * sanctioned use of strawberry red in the product UI.
 */
export function Wordmark({ className, short = false }: { className?: string; short?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-6 font-heading font-bold text-foreground', className)}>
      <span aria-hidden="true" className="size-10 rounded-full bg-strawberry" />
      {short ? 'Jos S&G' : 'Jos Strawberries and Grains'}
    </span>
  );
}
