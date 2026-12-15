import { useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, CircleCheckIcon, MapPinIcon, ShieldCheckIcon, ThermometerIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError, unwrap } from '@/lib/api';
import { daysBetween, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import type { Money, Unit } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';
import { UnitPhoto } from './ColdRoomResultsPage';
import {
  coldRoomSearchQuery,
  paths,
  produceTypesQuery,
  readSearch,
  searchToParams,
  type ColdRoomSearch,
} from './coldRoomSearch';

// Cold room details and the price sheet (PRD F4, F5).
// Design: Figma "Farmer app" → "Farmer / Cold room details" and "Price details sheet".
export function UnitDetailsPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const search = readSearch(params);
  const unit = useQuery({
    queryKey: ['unit', id],
    queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id } } })),
  });

  const backHref = search ? `${paths.results}?${searchToParams(search)}` : paths.search;

  if (unit.isPending) return <DetailsSkeleton />;
  if (unit.isError) {
    const gone = unit.error instanceof ApiError && unit.error.status === 404;
    return (
      <FarmerPage>
        <div role="alert" className="flex flex-col items-start gap-10">
          <h1 className="text-20 font-semibold">{gone ? 'This cold room is no longer listed' : 'We could not load this cold room'}</h1>
          <p className="text-16 text-muted-foreground">
            {gone ? 'The owner may have paused or removed it.' : 'Check your internet connection and try again.'}
          </p>
          <div className="flex gap-10">
            {!gone && <Button onClick={() => unit.refetch()}>Try again</Button>}
            <Button asChild variant="secondary">
              <Link to={backHref}>Back to results</Link>
            </Button>
          </div>
        </div>
      </FarmerPage>
    );
  }
  return <Details unit={unit.data} search={search} backHref={backHref} />;
}

function Details({ unit, search, backHref }: { unit: Unit; search: ColdRoomSearch | null; backHref: string }) {
  const produceTypes = useQuery(produceTypesQuery());
  // Free space for the farmer's dates comes from the search (shared cache).
  const results = useQuery({ ...coldRoomSearchQuery(search!), enabled: !!search });
  const match = results.data?.data.find((r) => r.unit.id === unit.id);

  const rate = unit.stationary?.pricePerKgPerDay;
  const produce = produceTypes.data?.data.find((p) => p.id === search?.produce);
  const accepted = (produceTypes.data?.data ?? []).filter((p) => unit.produceTypeIds.includes(p.id));
  const days = search ? daysBetween(search.from, search.to) : 0;
  // Same formula as the API quote (docs/api-contract.md, Quote). The API
  // quote is the binding price; it runs when the farmer books.
  const price =
    search && rate
      ? {
          line: `${formatKg(search.kg)} × ${days} days × ${formatMoney(rate)}`,
          total: { amount: search.kg * days * rate.amount, currency: rate.currency } satisfies Money,
        }
      : null;
  // Logged-out farmers go through log-in and come back to this review screen.
  const bookHref = search ? `${paths.book(unit.id)}?${searchToParams(search)}` : paths.search;
  const location = unit.stationary?.location;

  return (
    <>
      <main className="mx-auto w-full max-w-[560px] pb-116">
        <PhotoStrip photos={unit.photos} backHref={backHref} />

        <div className="flex flex-col gap-27 px-17 pt-17">
          <div className="flex flex-col gap-4">
            <h1 className="text-26 font-bold">{unit.name}</h1>
            <p className="text-16 text-muted-foreground">{unit.ownerName}</p>
            {location && (
              <p className="flex items-center gap-6 pt-6 text-13">
                <MapPinIcon aria-hidden="true" className="size-16 shrink-0" />
                {location.address}
                {location.lga ? `, ${location.lga}` : ''}
              </p>
            )}
          </div>

          {/* No live reading before booking: the API only shares readings with
              farmers who have booked (GET /units/{id}/readings/latest). */}
          <div className="flex items-start gap-10 rounded-17 bg-surface p-10 pr-17">
            <span className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft">
              <ThermometerIcon aria-hidden="true" className="size-20 text-primary-strong" />
            </span>
            <div className="py-2">
              {produce ? (
                <p className="text-16 font-medium">
                  Safe range for {produce.name.toLowerCase()}: {produce.safeRange.tempMinC}–{produce.safeRange.tempMaxC} °C
                </p>
              ) : (
                <p className="text-16 font-medium">Temperature</p>
              )}
              <p className="text-13 text-muted-foreground">
                {unit.deviceId
                  ? 'This room has a temperature sensor. You can check it live after you book.'
                  : 'This room has no temperature sensor yet.'}
              </p>
            </div>
          </div>

          {search && (
            <section aria-labelledby="your-booking" className="flex flex-col gap-10 rounded-17 bg-surface p-17">
              <div className="flex items-center justify-between gap-10">
                <h2 id="your-booking" className="text-20 font-semibold">
                  Your booking
                </h2>
                <Link
                  to={`${paths.search}?${searchToParams(search)}`}
                  className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
                >
                  Change
                </Link>
              </div>
              <dl className="flex flex-col gap-10">
                <Row label="Produce">{produce?.name ?? search.produce}</Row>
                <Row label="Amount">{formatKg(search.kg)}</Row>
                <Row label="Dates">
                  {formatDayRange(search.from, search.to).replace('–', ' to ')} · {days} {days === 1 ? 'day' : 'days'}
                </Row>
              </dl>
            </section>
          )}

          <section aria-labelledby="about" className="flex flex-col gap-10">
            <h2 id="about" className="text-20 font-semibold">
              About this cold room
            </h2>
            <dl className="flex flex-col gap-10">
              <Row label="Total space">{formatKg(unit.capacityKg)}</Row>
              {match && <Row label="Free for your dates">{formatKg(match.freeCapacityKg)}</Row>}
              {rate && <Row label="Price">{formatMoney(rate)} per kg per day</Row>}
            </dl>
            {accepted.length > 0 && (
              <div className="flex flex-col gap-6">
                <p className="text-16 text-muted-foreground">Takes</p>
                <ul className="flex flex-wrap gap-6">
                  {accepted.map((p) => (
                    <li key={p.id}>
                      <Badge>{p.name}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {location && (
            <section aria-labelledby="location" className="flex flex-col items-start gap-10">
              <h2 id="location" className="text-20 font-semibold">
                Location
              </h2>
              <p className="text-16">
                {location.address}
                {location.lga ? `, ${location.lga}` : ''}, {location.state}
              </p>
              <Button asChild variant="outline">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Maps
                </a>
              </Button>
            </section>
          )}
        </div>
      </main>

      <BookBar price={price} rate={rate} bookHref={bookHref} changeHref={paths.search} />
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-17">
      <dt className="text-16 text-muted-foreground">{label}</dt>
      <dd className="text-right text-16 font-medium">{children}</dd>
    </div>
  );
}

/** Photos scroll sideways and snap. The badge says which photo is showing. */
function PhotoStrip({ photos, backHref }: { photos: string[]; backHref: string }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="relative">
      {photos.length > 0 ? (
        <div
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          aria-label="Photos"
        >
          {photos.map((src, i) => (
            <img
              key={src}
              src={src}
              alt={i === 0 ? 'The cold room' : ''}
              className="aspect-[3/2] w-full shrink-0 snap-center object-cover"
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
          ))}
        </div>
      ) : (
        <UnitPhoto className="aspect-[3/2]" />
      )}
      <Button asChild variant="outline" size="icon" className="absolute top-17 left-17 rounded-full border-0 bg-field shadow-float">
        <Link to={backHref} aria-label="Back to results">
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
      </Button>
      {photos.length > 1 && (
        <Badge className="absolute right-17 bottom-17" aria-live="polite">
          {index + 1} of {photos.length}
        </Badge>
      )}
    </div>
  );
}

function BookBar({
  price,
  rate,
  bookHref,
  changeHref,
}: {
  price: { line: string; total: Money } | null;
  rate?: Money;
  bookHref: string;
  changeHref: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-field px-17 pt-10 pb-[max(17px,env(safe-area-inset-bottom))] shadow-float">
      <div className="mx-auto flex max-w-[526px] items-center justify-between gap-17">
        {price ? (
          <Sheet>
            <SheetTrigger asChild>
              <button type="button" className="flex min-h-44 flex-col items-start text-left">
                <span className="text-20 font-semibold">{formatMoney(price.total)} total</span>
                <span className="text-13 font-semibold text-primary-strong underline underline-offset-4">
                  See price details
                </span>
              </button>
            </SheetTrigger>
            <PriceSheet price={price} bookHref={bookHref} />
          </Sheet>
        ) : (
          <p className="text-16 font-semibold">{rate ? `${formatMoney(rate)} per kg per day` : ''}</p>
        )}
        {price ? (
          <Button asChild>
            <Link to={bookHref}>Book this room</Link>
          </Button>
        ) : (
          <Button asChild>
            <Link to={changeHref}>Choose dates</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function PriceSheet({ price, bookHref }: { price: { line: string; total: Money }; bookHref: string }) {
  return (
    <SheetContent side="bottom" className="mx-auto max-w-[560px]">
      <SheetHeader>
        <SheetTitle>Price details</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-17">
        <dl className="flex flex-col gap-10">
          <div className="flex items-baseline justify-between gap-17">
            <dt className="text-16 text-muted-foreground">{price.line}</dt>
            <dd className="text-16 font-medium">{formatMoney(price.total)}</dd>
          </div>
          <Separator />
          <div className="flex items-baseline justify-between gap-17">
            <dt className="text-20 font-semibold">Total</dt>
            <dd className="text-20 font-semibold">{formatMoney(price.total)}</dd>
          </div>
        </dl>
        <ul className="flex flex-col gap-10 text-13">
          <li className="flex gap-10">
            <ShieldCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            We hold your money and pay the owner after you collect your produce.
          </li>
          <li className="flex gap-10">
            <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            Cancel before check-in for a full refund.
          </li>
        </ul>
      </SheetBody>
      <SheetFooter>
        <Button asChild size="lg">
          <Link to={bookHref}>Continue to payment</Link>
        </Button>
      </SheetFooter>
    </SheetContent>
  );
}

function DetailsSkeleton() {
  return (
    <main aria-busy="true" aria-label="Loading cold room" className="mx-auto w-full max-w-[560px]">
      <Skeleton className="aspect-[3/2] w-full rounded-none" />
      <div className="flex flex-col gap-10 p-17">
        <Skeleton className="h-32 w-1/2 rounded-6" />
        <Skeleton className="h-24 w-1/3 rounded-6" />
        <Skeleton className="mt-17 h-72 w-full rounded-17" />
        <Skeleton className="h-116 w-full rounded-17" />
      </div>
    </main>
  );
}
