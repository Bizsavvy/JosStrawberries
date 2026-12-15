import { useEffect, useState, type ReactNode } from 'react';
import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import type { Booking } from '@/lib/types';
import { paths } from './coldRoomSearch';

export function bookingQuery(id: string) {
  return queryOptions({
    queryKey: ['booking', id],
    queryFn: () => unwrap(api.GET('/bookings/{id}', { params: { path: { id } } })),
  });
}

export function bookingsQuery() {
  return queryOptions({
    queryKey: ['bookings'],
    queryFn: () => unwrap(api.GET('/bookings', { params: { query: { limit: 100 } } })),
  });
}

/** Bookings that still need something to happen. The rest are past. */
export const UPCOMING: Booking['status'][] = ['PENDING_PAYMENT', 'AWAITING_OWNER', 'CONFIRMED', 'IN_PROGRESS'];

/**
 * Starts payment and leaves the app for the checkout page
 * (docs/api-contract.md, Payment steps). The provider sends the farmer back to
 * the payment return screen with ?reference=.
 */
export async function startPayment(bookingId: string) {
  const callbackUrl = `${window.location.origin}${paths.paymentReturn(bookingId)}`;
  const { checkoutUrl } = await unwrap(
    api.POST('/bookings/{id}/pay', { params: { path: { id: bookingId } }, body: { callbackUrl } }),
  );
  window.location.assign(checkoutUrl);
  // Stay pending until the browser leaves, so the button keeps its spinner.
  await new Promise(() => {});
}

const lagosTime = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });

/** "10:15 am", in West Africa Time. */
export const formatTime = (iso: string) => lagosTime.format(new Date(iso));

/** Re-renders every 30 seconds, for "held until" and "updated 2 min ago" text. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** A label and value row, for booking and price details. */
export function DetailRow({ label, children, strong = false }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-17">
      <dt className={strong ? 'text-20 font-semibold' : 'text-16 text-muted-foreground'}>{label}</dt>
      <dd className={strong ? 'text-right text-20 font-semibold' : 'text-right text-16 font-medium'}>{children}</dd>
    </div>
  );
}
