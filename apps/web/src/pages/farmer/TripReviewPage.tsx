import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, CircleCheckIcon, ClockIcon, MessageSquareIcon, ShieldCheckIcon, ThermometerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { UnitPhoto } from './ColdRoomResultsPage';
import { paths, produceTypesQuery } from './coldRoomSearch';
import { DetailRow, startPayment } from './bookingShared';
import { useFarmer } from './FarmerGate';
import { readTripSearch, tripBody, tripPaths, tripToParams, type TripSearch } from './tripSearch';
import { tripWhen } from './VehicleResultsPage';

// Review and pay for a trip (PRD F5, F6). The API quote is the binding price.
export function TripReviewPage() {
  const { unitId = '' } = useParams();
  const [params] = useSearchParams();
  const search = readTripSearch(params);
  if (!search) return <Navigate to={`${paths.search}?type=MOBILE`} replace />;
  return <Review unitId={unitId} search={search} />;
}

function Review({ unitId, search }: { unitId: string; search: TripSearch }) {
  const me = useFarmer();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const resultsHref = `${tripPaths.results}?${tripToParams(search)}`;

  const unit = useQuery({
    queryKey: ['unit', unitId],
    queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id: unitId } } })),
  });
  const produceTypes = useQuery(produceTypesQuery());
  const body = tripBody(unitId, search);
  const quote = useQuery({
    queryKey: ['quote', body],
    queryFn: () => unwrap(api.POST('/bookings/quote', { body })),
    staleTime: 0,
  });

  const book = useMutation({
    mutationFn: async () => {
      const booking = await unwrap(api.POST('/bookings', { body }));
      queryClient.setQueryData(['booking', booking.id], booking);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      try {
        await startPayment(booking.id);
      } catch {
        // The booking exists, so paying again starts from the booking itself.
        navigate(paths.booking(booking.id), { state: { payError: true } });
      }
    },
  });

  const produce = produceTypes.data?.data.find((p) => p.id === search.produce);
  const price = quote.data?.available ? quote.data.price : undefined;
  const vehicle = unit.data?.mobile;

  return (
    <>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-27 px-17 pt-17 pb-116">
        <div className="flex flex-col items-start gap-17">
          <Button asChild variant="secondary" size="icon" className="rounded-full">
            <Link to={resultsHref} aria-label="Back to vehicles">
              <ArrowLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          <h1 className="text-26 font-bold">Review and pay</h1>
        </div>

        {unit.isPending ? (
          <Skeleton className="h-72 w-full rounded-17" />
        ) : unit.data ? (
          <div className="flex flex-col gap-10">
            <div className="flex items-center gap-17">
              <div className="size-72 shrink-0 overflow-hidden rounded-10">
                <UnitPhoto src={unit.data.photos[0]} vehicle className="h-full" />
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <p className="text-16 font-semibold">{unit.data.name}</p>
                <p className="text-13 text-muted-foreground">{unit.data.ownerName}</p>
                {vehicle && (
                  <p className="text-13">
                    {vehicle.vehicleType} · {vehicle.plateNumber} · up to {formatKg(unit.data.capacityKg)}
                  </p>
                )}
              </div>
            </div>
            <p className="flex items-start gap-10 rounded-17 bg-surface p-10 pr-17 text-13">
              <span className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                <ThermometerIcon aria-hidden="true" className="size-20 text-primary-strong" />
              </span>
              <span className="py-2">
                {unit.data.deviceId
                  ? 'This vehicle has a temperature sensor. You can follow the trip and the temperature after you book.'
                  : 'This vehicle has no temperature sensor yet. You can still follow each stage of the trip.'}
              </span>
            </p>
          </div>
        ) : null}

        <section aria-labelledby="your-trip" className="flex flex-col gap-10 rounded-17 bg-surface p-17">
          <div className="flex items-center justify-between gap-10">
            <h2 id="your-trip" className="text-20 font-semibold">
              Your trip
            </h2>
            <Link
              to={`${paths.search}?${tripToParams(search)}`}
              className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4"
            >
              Change
            </Link>
          </div>
          <dl className="flex flex-col gap-10">
            <DetailRow label="Pickup">{search.pickup}</DetailRow>
            <DetailRow label="Drop-off">{search.dropoff}</DetailRow>
            <DetailRow label="Pickup time">{tripWhen(search)}</DetailRow>
            <DetailRow label="Produce">
              {formatKg(search.kg)} {(produce?.name ?? search.produce).toLowerCase()}
            </DetailRow>
          </dl>
        </section>

        <section aria-labelledby="price" aria-busy={quote.isPending} className="flex flex-col gap-10">
          <h2 id="price" className="text-20 font-semibold">
            Price
          </h2>
          {quote.isPending ? (
            <div className="flex flex-col gap-10">
              <Skeleton className="h-24 w-full rounded-6" />
              <Skeleton className="h-24 w-full rounded-6" />
              <Skeleton className="h-28 w-1/2 self-end rounded-6" />
            </div>
          ) : quote.isError ? (
            <div role="alert" className="flex flex-col items-start gap-10">
              <p className="text-16">We could not get the price. Check your internet connection and try again.</p>
              <Button variant="secondary" onClick={() => quote.refetch()}>
                Try again
              </Button>
            </div>
          ) : !quote.data.available ? (
            <div role="alert" className="flex flex-col items-start gap-10 rounded-17 bg-danger-soft p-17">
              <p className="text-16 font-semibold text-danger-strong">You cannot book this vehicle for this trip</p>
              <p className="text-16">{quote.data.reason ?? 'It is not free at that time.'}</p>
              <Button asChild variant="secondary">
                <Link to={resultsHref}>See other vehicles</Link>
              </Button>
            </div>
          ) : (
            <dl className="flex flex-col gap-10">
              {quote.data.price!.lines.map((line) => (
                <DetailRow key={line.label} label={line.label}>
                  {formatMoney(line.amount)}
                </DetailRow>
              ))}
              <Separator />
              <DetailRow label="Total" strong>
                {formatMoney(quote.data.price!.total)}
              </DetailRow>
            </dl>
          )}
        </section>

        <ul className="flex flex-col gap-10 text-13">
          <li className="flex gap-10">
            <ClockIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            The owner has 30 minutes to accept. If they do not, you get a full refund.
          </li>
          <li className="flex gap-10">
            <ShieldCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            We hold your money and pay the owner after you confirm delivery.
          </li>
          <li className="flex gap-10">
            <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            Cancel before pickup for a full refund.
          </li>
          <li className="flex gap-10">
            <MessageSquareIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
            We text your booking code to {formatPhone(me.user.phone)}.
          </li>
        </ul>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-field px-17 pt-10 pb-[max(17px,env(safe-area-inset-bottom))] shadow-float">
        <div className="mx-auto flex max-w-[526px] flex-col gap-10">
          {book.isError && (
            <p role="alert" className="text-13 text-danger-strong">
              {book.error instanceof ApiError && book.error.status === 409
                ? 'This vehicle is no longer free at that time. Choose another vehicle.'
                : 'We could not create your booking. Check your internet connection and try again.'}
            </p>
          )}
          <Button size="lg" disabled={!price || book.isPending} onClick={() => book.mutate()}>
            {book.isPending ? (
              <>
                <Spinner aria-hidden="true" /> Opening payment…
              </>
            ) : price ? (
              `Pay ${formatMoney(price.total)}`
            ) : (
              'Pay'
            )}
          </Button>
          <p className="text-center text-13 text-muted-foreground">You pay on a secure payment page.</p>
        </div>
      </div>
    </>
  );
}
