import { useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, InfoIcon, MapPinIcon, PackageIcon, PencilIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { RevealList } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ApiError } from '@/lib/api';
import { daysBetween, formatDayRange, formatDistance, formatKg, formatMoney } from '@/lib/format';
import { shortPlace } from '@/lib/places';
import type { StationarySearchResult } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';
import {
  coldRoomSearchQuery,
  paths,
  produceTypesQuery,
  readSearch,
  searchToParams,
  type ColdRoomSearch,
} from './coldRoomSearch';

type Sort = 'nearest' | 'price';
const MAX_RADIUS_KM = 200;

// Cold room results. Design: Figma "Farmer app" → "Farmer / Cold room results".
export function ColdRoomResultsPage() {
  const [params, setParams] = useSearchParams();
  const search = readSearch(params);
  if (!search) return <Navigate to={paths.search} replace />;
  return <Results search={search} widen={() => setParams(searchToParams({ ...search, radiusKm: Math.min(search.radiusKm * 2, MAX_RADIUS_KM) }))} />;
}

function Results({ search, widen }: { search: ColdRoomSearch; widen: () => void }) {
  const query = useQuery(coldRoomSearchQuery(search));
  const produceTypes = useQuery(produceTypesQuery());
  const [sort, setSort] = useState<Sort>('nearest');

  const produceName = produceTypes.data?.data.find((p) => p.id === search.produce)?.name ?? search.produce;
  const days = daysBetween(search.from, search.to);
  const place = shortPlace(search.place);
  const editHref = `${paths.search}?${searchToParams(search)}`;

  // The API returns nearest first. "Lowest price" sorts the loaded page (DD-020).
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
            <span className="truncate text-16 font-medium">{search.place}</span>
            <span className="truncate text-13 text-muted-foreground">
              {produceName} · {formatKg(search.kg)} · {formatDayRange(search.from, search.to)}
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
          <p className="text-16 font-semibold text-danger-strong">We could not load cold rooms</p>
          <p className="text-13 text-danger-strong">
            {query.error instanceof ApiError ? query.error.message : 'Check your internet connection and try again.'}
          </p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-start gap-10 pt-10">
          <h1 className="text-20 font-semibold">No cold rooms near {place} have space</h1>
          <p className="text-16 text-muted-foreground">
            We found no cold room within {search.radiusKm} km that can take {formatKg(search.kg)} of{' '}
            {produceName.toLowerCase()} for {formatDayRange(search.from, search.to)}. Try a wider area, less produce,
            or other dates.
          </p>
          <div className="flex flex-wrap gap-10 pt-6">
            {search.radiusKm < MAX_RADIUS_KM && <Button onClick={widen}>Search a wider area</Button>}
            <Button asChild variant="secondary">
              <Link to={editHref}>Change search</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4 pt-10">
            <h1 className="text-20 font-semibold">
              {results.length} {results.length === 1 ? 'cold room' : 'cold rooms'} near {place}
            </h1>
            <p className="text-13 text-muted-foreground">
              Prices are for {formatKg(search.kg)} of {produceName.toLowerCase()} for {days} {days === 1 ? 'day' : 'days'}.
            </p>
          </div>
          <ToggleGroup type="single" value={sort} onValueChange={(v) => v && setSort(v as Sort)} aria-label="Sort by">
            <ToggleGroupItem value="nearest">Nearest</ToggleGroupItem>
            <ToggleGroupItem value="price">Lowest price</ToggleGroupItem>
          </ToggleGroup>
          <RevealList className="flex flex-col gap-17">
            {results.map((r) => (
              <li key={r.unit.id}>
                <ColdRoomCard result={r} href={`${paths.unit(r.unit.id)}?${searchToParams(search)}`} />
              </li>
            ))}
          </RevealList>
          <p className="flex gap-6 text-13 text-muted-foreground">
            <InfoIcon aria-hidden="true" className="mt-2 size-16 shrink-0" />
            We only show cold rooms with space for all {days} {days === 1 ? 'day' : 'days'}.
          </p>
        </>
      )}
    </FarmerPage>
  );
}

/** Search result card (Figma component "Unit card"). The whole card is one link. */
function ColdRoomCard({ result, href }: { result: StationarySearchResult; href: string }) {
  const { unit, distanceKm, freeCapacityKg, total } = result;
  return (
    <Link
      to={href}
      className="block overflow-hidden rounded-17 bg-surface press-card hover:bg-surface-high"
    >
      <UnitPhoto src={unit.photos[0]} className="aspect-[2/1]" />
      <div className="flex flex-col gap-10 p-17">
        <div>
          <h2 className="text-20 font-semibold">{unit.name}</h2>
          <p className="text-13 text-muted-foreground">
            {unit.ownerName}
            {unit.stationary?.location.address ? ` · ${unit.stationary.location.address}` : ''}
          </p>
        </div>
        <p className="flex flex-wrap gap-x-17 gap-y-4 text-13">
          <span className="inline-flex items-center gap-4">
            <MapPinIcon aria-hidden="true" className="size-16" /> {formatDistance(distanceKm)}
          </span>
          <span className="inline-flex items-center gap-4">
            <PackageIcon aria-hidden="true" className="size-16" /> {formatKg(freeCapacityKg)} free
          </span>
        </p>
        <p className="flex items-baseline gap-6">
          <span className="text-26 font-bold">{formatMoney(total)}</span>
          <span className="text-13 text-muted-foreground">total</span>
        </p>
        {unit.stationary && (
          <p className="text-13 text-muted-foreground">{formatMoney(unit.stationary.pricePerKgPerDay)} per kg per day</p>
        )}
      </div>
    </Link>
  );
}

/** A unit photo, or a calm placeholder when the owner has not added one. */
export function UnitPhoto({ src, className, vehicle }: { src?: string; className?: string; vehicle?: boolean }) {
  if (!src) {
    const Icon = vehicle ? TruckIcon : SnowflakeIcon;
    return (
      <div className={`flex w-full items-center justify-center bg-surface-high ${className ?? ''}`}>
        <Icon aria-hidden="true" className="size-27 text-muted-foreground" />
      </div>
    );
  }
  return <img src={src} alt="" loading="lazy" decoding="async" className={`w-full object-cover ${className ?? ''}`} />;
}

function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading cold rooms" className="flex flex-col gap-17 pt-10">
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
