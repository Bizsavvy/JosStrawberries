import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ClipboardListIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatMoney } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import { bookingStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { produceTypesQuery } from '../farmer/coldRoomSearch';
import { formatTime } from '../farmer/bookingShared';
import { OwnerPage } from './OwnerLayout';
import {
  bookingLoad,
  bookingWhen,
  OWNER_GROUPS,
  ownerBookingsQuery,
  ownerPayout,
  ownerUnitsQuery,
  type OwnerGroup,
} from './ownerShared';

const TABS: { value: OwnerGroup; label: string }[] = [
  { value: 'requests', label: 'Requests' },
  { value: 'active', label: 'Active' },
  { value: 'past', label: 'Past' },
];

const EMPTY: Record<OwnerGroup, { title: string; body: string }> = {
  requests: { title: 'No trip requests', body: 'When a farmer books one of your vehicles, the request shows here.' },
  active: { title: 'No active bookings', body: 'Paid bookings show here until the farmer collects or the trip ends.' },
  past: { title: 'No past bookings', body: 'Finished, cancelled and declined bookings show here.' },
};

// All bookings on the owner's units (PRD O4). Group and unit live in the URL.
export function OwnerBookingsPage() {
  const [params, setParams] = useSearchParams();
  const show = (TABS.some((t) => t.value === params.get('show')) ? params.get('show') : 'active') as OwnerGroup;
  const unitId = params.get('unit') ?? '';
  const list = useQuery(ownerBookingsQuery());
  const units = useQuery(ownerUnitsQuery());
  const produceTypes = useQuery(produceTypesQuery());
  const produceName = (id: string) => produceTypes.data?.data.find((p) => p.id === id)?.name;

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const all = (list.data?.data ?? []).filter((b) => !unitId || b.unit.id === unitId);
  const group = (g: OwnerGroup) => all.filter((b) => (OWNER_GROUPS[g] as Booking['status'][]).includes(b.status));

  return (
    <OwnerPage>
      <h1 className="text-26 font-bold">Bookings</h1>

      <div className="flex flex-col gap-10">
        <label htmlFor="unit-filter" className="sr-only">
          Unit
        </label>
        <NativeSelect id="unit-filter" value={unitId} onChange={(e) => setParam('unit', e.target.value)}>
          <NativeSelectOption value="">All units</NativeSelectOption>
          {units.data?.data.map((u) => (
            <NativeSelectOption key={u.id} value={u.id}>
              {u.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        <Tabs value={show} onValueChange={(v) => setParam('show', v === 'active' ? '' : v)}>
          <TabsList className="w-full">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                {list.data && t.value === 'requests' && group('requests').length > 0 && ` (${group('requests').length})`}
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map(({ value }) => (
            <TabsContent key={value} value={value} className="pt-17">
              {list.isPending ? (
                <div aria-busy="true" aria-label="Loading bookings" className="flex flex-col gap-10">
                  <Skeleton className="h-116 w-full rounded-17" />
                  <Skeleton className="h-116 w-full rounded-17" />
                </div>
              ) : list.isError ? (
                <div role="alert" className="flex flex-col items-start gap-10">
                  <p className="text-16 font-semibold">We could not load your bookings</p>
                  <p className="text-16 text-muted-foreground">Check your internet connection and try again.</p>
                  <Button variant="secondary" onClick={() => list.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : group(value).length === 0 ? (
                <div className="flex flex-col items-center gap-10 px-17 py-44 text-center">
                  <span className="flex size-72 items-center justify-center rounded-full bg-surface-high">
                    <ClipboardListIcon aria-hidden="true" className="size-27 text-muted-foreground" />
                  </span>
                  <p className="text-20 font-semibold">{EMPTY[value].title}</p>
                  <p className="text-16 text-muted-foreground">{EMPTY[value].body}</p>
                </div>
              ) : (
                <RevealList className="flex flex-col gap-10">
                  {group(value).map((b) => (
                    <li key={b.id}>
                      <OwnerBookingCard booking={b} produce={produceName(b.produceTypeId)} />
                    </li>
                  ))}
                </RevealList>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </OwnerPage>
  );
}

function OwnerBookingCard({ booking: b, produce }: { booking: Booking; produce?: string }) {
  return (
    <Link
      to={ownerPaths.booking(b.id)}
      className="flex flex-col gap-6 rounded-17 bg-surface p-17 press-card outline-none hover:bg-surface-high focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-10">
        <p className="text-16 font-semibold">{b.farmer.fullName}</p>
        <StatusBadge look={bookingStatusLook(b.status, b.type, 'owner')} className="shrink-0" />
      </div>
      <p className="text-13 text-muted-foreground">
        {b.unit.name} · {bookingWhen(b)}
      </p>
      <p className="text-13">
        {bookingLoad(b, produce)} · {b.code} · You get {formatMoney(ownerPayout(b))}
      </p>
      {b.status === 'AWAITING_OWNER' && b.expiresAt && (
        <p className="text-13 font-semibold text-warning-strong">Answer by {formatTime(b.expiresAt)}</p>
      )}
    </Link>
  );
}
