import { Badge } from '@/components/ui/badge';
import type { StatusLook } from '@/lib/status';

/** A status pill: tone + icon + words. Use with bookingStatusLook or unitStatusLook. */
export function StatusBadge({ look, className }: { look: StatusLook; className?: string }) {
  const Icon = look.icon;
  return (
    <Badge variant={look.tone} className={className}>
      <Icon aria-hidden="true" />
      {look.label}
    </Badge>
  );
}
