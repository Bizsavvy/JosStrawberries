import { useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, InfoIcon, MapPinIcon, PackageIcon, PencilIcon, RouteIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ApiError } from '@/lib/api';
import { formatDay, formatKg, formatMoney } from '@/lib/format';
import { shortPlace } from '@/lib/places';
import type { MobileSearchResult } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';
import { UnitPhoto } from './ColdRoomResultsPage';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { readTripSearch, tripPaths, tripSearchQuery, tripToParams, type TripSearch } from './tripSearch';

type Sort = 'nearest' | 'price';

/** "Wed 16 Dec, 07:00" */
export const tripWhen = (s: Pick<TripSearch, 'date' | 'time'>) => `${formatDay(s.date)}, ${s.time}`;

// Vehicle results (PRD F2, F3). Same layout as the cold room results.
export function VehicleResultsPage() {
  const [params] = useSearchParams();
  const search = readTripSearch(params);
  if (!search) return <Navigate to={`${paths.search}?type=MOBILE`} replace />;
  return <Results search={search} />;
}

function Results({ search }: { search: TripSearch }) {
  const query = useQuery(tripSearchQuery(search));
  const produceTypes = useQuery(produceTypesQuery());
  const [sort, setSort] = useState<Sort>('nearest');

  const produceName = produceTypes.data?.data.find((p) => p.id === search.produce)?.name ?? search.produce;
  const route = `${shortPlace(search.pickup)} to ${shortPlace(search.dropoff)}`;
  const editHref = `${paths.search}?${tripToParams(search)}`;
  const tripKm = query.data?.data[0]?.tripDistanceKm;

  const results = useMemo(() => {
    const list = [...(query.data?.data ?? [])];
    if (sort === 'price') list.sort((a, b) => a.total.amount - b.total.amount);
    return list;
  }, [query.data, sort]);

  return (
    <FarmerPage withTabBar className="gap-17 pt-17">
      <div className="flex items-center gap-10">
        <Button asChild variant="secondary" size="icon" className="rounded-full">
          <Link to={editHref} aria-label="Back to search">
            <ArrowLeftIcon aria-hidden="true" />
          </Link>
        </Button>
        <Link
          to={editHref}
          className="flex min-h-44 min-w-0 flex-1 items-center gap-10 rounded-full bg-surface py-6 pr-17 pl-17 hover:bg-surface-high"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-16 font-medium">{route}</span>
            <span className="truncate text-13 text-muted-foreground">
              {produceName} · {formatKg(search.kg)} · {tripWhen(search)}
            </span>
          </span>
          <PencilIcon aria-hidden="true" className="size-20 shrink-0" />
          <span className="sr-only">Change search</span>
        </Link>
      </div>

      {query.isPending ? (
        <ResultsSkeleton />
      ) : query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-10 rounded-17 bg-danger-soft p-17">
          <p className="text-16 font-semibold text-danger-strong">We could not load vehicles</p>
          <p className="text-13 text-danger-strong">
            {query.error instanceof ApiError ? query.error.message : 'Check your internet connection and try again.'}
          </p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-start gap-10 pt-10">
          <h1 className="text-20 font-semibold">No vehicle is free for this trip</h1>
          <p className="text-16 text-muted-foreground">
            We found no cold vehicle near {shortPlace(search.pickup)} that can carry {formatKg(search.kg)} of{' '}
            {produceName.toLowerCase()} on {tripWhen(search)}. Try another time, or less produce.
          </p>
          <Button asChild variant="secondary" className="mt-6">
            <Link to={editHref}>Change search</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4 pt-10">
            <h1 className="text-20 font-semibold">
              {results.length} {results.length === 1 ? 'vehicle' : 'vehicles'} for {route}
            </h1>
            <p className="text-13 text-muted-foreground">
              Prices are for the whole trip{tripKm ? `, about ${Math.round(tripKm)} km` : ''}.
            </p>
          </div>
          <ToggleGroup type="single" value={sort} onValueChange={(v) => v && setSort(v as Sort)} aria-label="Sort by">
            <ToggleGroupItem value="nearest">Nearest</ToggleGroupItem>
            <ToggleGroupItem value="price">Lowest price</ToggleGroupItem>
          </ToggleGroup>
          <RevealList className="flex flex-col gap-17">
            {results.map((r) => (
              <li key={r.unit.id}>
                <VehicleCard result={r} href={`${tripPaths.book(r.unit.id)}?${tripToParams(search)}`} />
              </li>
            ))}
          </RevealList>
          <p className="flex gap-6 text-13 text-muted-foreground">
            <InfoIcon aria-hidden="true" className="mt-2 size-16 shrink-0" />
            We only show vehicles that are free at your pickup time and can carry all your produce.
          </p>
        </>
      )}
    </FarmerPage>
  );
}

function VehicleCard({ result, href }: { result: MobileSearchResult; href: string }) {
  const { unit, distanceKm, total } = result;
  return (
    <Link to={href} className="block overflow-hidden rounded-17 bg-surface press-card hover:bg-surface-high">
      <UnitPhoto src={unit.photos[0]} vehicle className="aspect-[2/1]" />
      <div className="flex flex-col gap-10 p-17">
        <div>
          <h2 className="text-20 font-semibold">{unit.name}</h2>
          <p className="text-13 text-muted-foreground">
            {unit.ownerName}
            {unit.mobile ? ` · ${unit.mobile.vehicleType}` : ''}
          </p>
        </div>
        <p className="flex flex-wrap gap-x-17 gap-y-4 text-13">
          <span className="inline-flex items-center gap-4">
            <MapPinIcon aria-hidden="true" className="size-16" />
            {distanceKm < 1 ? 'Based at your pickup' : `Based ${Math.round(distanceKm)} km from pickup`}
          </span>
          <span className="inline-flex items-center gap-4">
            <PackageIcon aria-hidden="true" className="size-16" /> Carries up to {formatKg(unit.capacityKg)}
          </span>
        </p>
        <p className="flex items-baseline gap-6">
          <span className="text-26 font-bold">{formatMoney(total)}</span>
          <span className="text-13 text-muted-foreground">for the trip</span>
        </p>
        {unit.mobile && (
          <p className="flex items-center gap-4 text-13 text-muted-foreground">
            <RouteIcon aria-hidden="true" className="size-16" />
            {formatMoney(unit.mobile.baseFee)} trip fee + {formatMoney(unit.mobile.pricePerKm)} per km
          </p>
        )}
      </div>
    </Link>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading vehicles" className="flex flex-col gap-17 pt-10">
      <Skeleton className="h-28 w-3/4 rounded-6" />
      <Skeleton className="h-20 w-1/2 rounded-6" />
      {[0, 1].map((i) => (
        <div key={i} className="overflow-hidden rounded-17 bg-surface">
          <Skeleton className="aspect-[2/1] w-full rounded-none" />
          <div className="flex flex-col gap-10 p-17">
            <Skeleton className="h-24 w-1/2 rounded-6" />
            <Skeleton className="h-20 w-2/3 rounded-6" />
            <Skeleton className="h-32 w-1/3 rounded-6" />
          </div>
        </div>
      ))}
    </div>
  );
}
