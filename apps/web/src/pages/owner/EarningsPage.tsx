import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CircleCheckIcon, CircleXIcon, ClockIcon, WalletIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, unwrap } from '@/lib/api';
import { formatDateTime, formatMoney } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import type { StatusLook } from '@/lib/status';
import { useMe } from './onboarding/OnboardingPage';
import { OwnerPage } from './OwnerLayout';
import { earningsQuery } from './ownerShared';

const PAYOUT_LOOK: Record<'PENDING' | 'PAID' | 'FAILED', StatusLook> = {
  PENDING: { label: 'On the way', tone: 'warning', icon: ClockIcon },
  PAID: { label: 'Paid', tone: 'success', icon: CircleCheckIcon },
  FAILED: { label: 'Failed', tone: 'danger', icon: CircleXIcon },
};

// Earnings (PRD O10): money held, paid out and commission, then each payout.
export function EarningsPage() {
  const me = useMe();
  const earnings = useQuery(earningsQuery());
  const payouts = useQuery({
    queryKey: ['owner', 'payouts'],
    queryFn: () => unwrap(api.GET('/owner/payouts', { params: { query: { limit: 50 } } })),
  });
  const account = me.ownerProfile?.payoutAccount;

  return (
    <OwnerPage>
      <h1 className="text-26 font-bold">Earnings</h1>

      {earnings.isPending ? (
        <Skeleton className="h-116 w-full rounded-17" />
      ) : earnings.isError ? (
        <div role="alert" className="flex flex-col items-start gap-10">
          <p className="text-16">We could not load your earnings. Check your internet connection and try again.</p>
          <Button variant="secondary" onClick={() => earnings.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-2 rounded-17 bg-primary-soft p-17">
            <p className="text-13 text-muted-foreground">Held for you</p>
            <p className="text-33 font-bold">{formatMoney(earnings.data.held)}</p>
            <p className="text-13">From paid bookings that are not finished yet. You get it when each one completes.</p>
          </div>
          <dl className="grid grid-cols-2 gap-10">
            <Tile label="Paid out" value={formatMoney(earnings.data.paidOut)} />
            <Tile label="Commission" value={formatMoney(earnings.data.commission)} />
            <Tile
              label="This month"
              value={formatMoney(earnings.data.thisMonth.paidOut)}
              note={`${earnings.data.thisMonth.bookings} ${earnings.data.thisMonth.bookings === 1 ? 'booking' : 'bookings'}`}
            />
          </dl>
          {account && (
            <p className="text-13 text-muted-foreground">
              We pay to {account.bankName} ····{account.accountNumberLast4}, {account.accountName}.
            </p>
          )}
        </div>
      )}

      <section aria-labelledby="payouts" className="flex flex-col gap-10">
        <h2 id="payouts" className="text-20 font-semibold">
          Payouts
        </h2>
        {payouts.isPending ? (
          <Skeleton className="h-72 w-full rounded-17" />
        ) : payouts.isError ? (
          <div role="alert" className="flex flex-col items-start gap-10">
            <p className="text-16">We could not load your payouts.</p>
            <Button variant="secondary" onClick={() => payouts.refetch()}>
              Try again
            </Button>
          </div>
        ) : payouts.data.data.length === 0 ? (
          <div className="flex flex-col items-center gap-10 px-17 py-27 text-center">
            <span className="flex size-72 items-center justify-center rounded-full bg-surface-high">
              <WalletIcon aria-hidden="true" className="size-27 text-muted-foreground" />
            </span>
            <p className="text-20 font-semibold">No payouts yet</p>
            <p className="text-16 text-muted-foreground">We pay you when a booking completes: at check-out or after delivery.</p>
          </div>
        ) : (
          <RevealList className="flex flex-col divide-y divide-border rounded-17 bg-surface px-17">
            {payouts.data.data.map((p) => (
              <li key={p.id}>
                <Link
                  to={ownerPaths.booking(p.bookingId)}
                  className="flex items-center justify-between gap-10 py-10 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex flex-col">
                    <span className="text-16 font-semibold">{formatMoney(p.amount)}</span>
                    <span className="text-13 text-muted-foreground">
                      {p.bookingCode} · {formatMoney(p.commission)} commission
                      {p.paidAt ? ` · ${formatDateTime(p.paidAt)}` : ''}
                    </span>
                  </span>
                  <StatusBadge look={PAYOUT_LOOK[p.status]} className="shrink-0" />
                </Link>
              </li>
            ))}
          </RevealList>
        )}
      </section>
    </OwnerPage>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-17 bg-surface p-17">
      <dt className="text-13 text-muted-foreground">{label}</dt>
      <dd className="text-20 font-semibold">{value}</dd>
      {note && <dd className="text-13 text-muted-foreground">{note}</dd>}
    </div>
  );
}
