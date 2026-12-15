import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ClipboardListIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDay, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { bookingStatusLook } from '@/lib/status';
import type { Booking } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { bookingsQuery, formatTime, UPCOMING } from './bookingShared';

// My bookings (PRD F7). Upcoming holds everything that still needs something
// to happen; Past holds the rest. The tab lives in the URL.
export function BookingsPage() {
  const [params, setParams] = useSearchParams();
  const show = params.get('show') === 'past' ? 'past' : 'upcoming';
  const list = useQuery(bookingsQuery());
  const produceTypes = useQuery(produceTypesQuery());
  const produceName = (id: string) => produceTypes.data?.data.find((p) => p.id === id)?.name.toLowerCase() ?? '';

  const all = list.data?.data ?? [];
  const groups = {
    upcoming: all.filter((b) => UPCOMING.includes(b.status)),
    past: all.filter((b) => !UPCOMING.includes(b.status)),
  };

  return (
    <FarmerPage withTabBar>
      <h1 className="text-26 font-bold">Bookings</h1>
      <Tabs value={show} onValueChange={(v) => setParams(v === 'past' ? { show: 'past' } : {}, { replace: true })}>
        <TabsList className="w-full">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>
        {(['upcoming', 'past'] as const).map((tab) => (
          <TabsContent key={tab} value={tab} className="pt-17">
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
            ) : groups[tab].length === 0 ? (
              <Empty tab={tab} />
            ) : (
              <RevealList className="flex flex-col gap-10">
                {groups[tab].map((b) => (
                  <li key={b.id}>
                    <BookingCard booking={b} produce={produceName(b.produceTypeId)} />
                  </li>
                ))}
              </RevealList>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </FarmerPage>
  );
}

const town = (address: string) => address.split(',')[0];

function BookingCard({ booking: b, produce }: { booking: Booking; produce: string }) {
  const when = b.stationary
    ? formatDayRange(b.stationary.startDate, b.stationary.endDate)
    : b.mobile
      ? `${town(b.mobile.pickup.address)} to ${town(b.mobile.dropoff.address)} · ${formatDay(b.mobile.pickupAt.slice(0, 10))}`
      : '';
  return (
    <Link
      to={paths.booking(b.id)}
      className="flex flex-col gap-6 rounded-17 bg-surface p-17 press-card outline-none hover:bg-surface-high focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-10">
        <p className="text-16 font-semibold">{b.unit.name}</p>
        <StatusBadge look={bookingStatusLook(b.status, b.type)} className="shrink-0" />
      </div>
      <p className="text-13 text-muted-foreground">
        {when} · {formatKg(b.quantityKg)} {produce}
      </p>
      <p className="text-13">
        {b.code} · {formatMoney(b.price.total)}
      </p>
      {b.status === 'PENDING_PAYMENT' && b.expiresAt && (
        <p className="text-13 font-semibold text-warning-strong">Pay by {formatTime(b.expiresAt)} to keep your space</p>
      )}
    </Link>
  );
}

function Empty({ tab }: { tab: 'upcoming' | 'past' }) {
  return (
    <div className="flex flex-col items-center gap-10 px-17 py-44 text-center">
      <span className="flex size-72 items-center justify-center rounded-full bg-surface-high">
        <ClipboardListIcon aria-hidden="true" className="size-27 text-muted-foreground" />
      </span>
      <p className="text-20 font-semibold">{tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}</p>
      <p className="text-16 text-muted-foreground">
        {tab === 'upcoming'
          ? 'Book a cold room near you to keep your harvest fresh for longer.'
          : 'Bookings you finish or cancel show here.'}
      </p>
      {tab === 'upcoming' && (
        <Button asChild className="mt-6">
          <Link to={paths.search}>Find cold storage</Link>
        </Button>
      )}
    </div>
  );
}
