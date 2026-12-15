import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { LocateFixedIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { addDays, todayInLagos } from '@/lib/format';
import { PLACES, findPlace } from '@/lib/places';
import { produceTypesQuery } from './coldRoomSearch';
import { pickupAtIso, readTripSearch, tripPaths, tripToParams } from './tripSearch';

type Errors = Partial<Record<'pickup' | 'dropoff' | 'kg' | 'when', string>>;

const MY_LOCATION = 'My location';
/** A trip needs at least this much notice, so the owner can accept and drive out. */
const MIN_NOTICE_MS = 2 * 60 * 60_000;

// Vehicle search (PRD F2): where to collect the produce, where it goes, and when.
export function TripSearchForm() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const produceTypes = useQuery(produceTypesQuery());
  const before = readTripSearch(params);

  const [pickup, setPickup] = useState(before?.pickup ?? '');
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(
    before && !findPlace(before.pickup) ? { lat: before.pickupLat, lng: before.pickupLng } : null,
  );
  const [dropoff, setDropoff] = useState(before?.dropoff ?? '');
  const [date, setDate] = useState(before?.date ?? addDays(todayInLagos(), 1));
  const [time, setTime] = useState(before?.time ?? '07:00');
  const [locating, setLocating] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  function locateMe() {
    const failed = () =>
      setErrors((e) => ({ ...e, pickup: 'Your phone did not share its location. Choose a place from the list.' }));
    if (!('geolocation' in navigator)) return failed();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setPickup(MY_LOCATION);
        setErrors((e) => ({ ...e, pickup: undefined }));
      },
      () => {
        setLocating(false);
        failed();
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const kg = Number(String(form.get('kg') ?? '').replace(/,/g, ''));
    const produce = String(form.get('produce') ?? '');
    const from = pickup === MY_LOCATION ? null : findPlace(pickup);
    const start = from ?? (pickup === MY_LOCATION ? here : null);
    const to = findPlace(dropoff);

    const next: Errors = {};
    if (!start) next.pickup = 'Choose a place from the list, or use your location.';
    if (!to) next.dropoff = 'Choose a place from the list.';
    else if (from && from.name === to.name) next.dropoff = 'Choose a drop-off that is not the pickup place.';
    if (!(kg > 0)) next.kg = 'Enter the amount in kg, like 800.';
    if (!date || !time) next.when = 'Choose the pickup date and time.';
    else if (Date.parse(pickupAtIso({ date, time })) < Date.now() + MIN_NOTICE_MS) {
      next.when = 'Choose a time at least 2 hours from now, so the owner can get there.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !start || !to) return;

    const search = tripToParams({
      pickup: from?.name ?? MY_LOCATION,
      pickupLat: start.lat,
      pickupLng: start.lng,
      dropoff: to.name,
      dropoffLat: to.lat,
      dropoffLng: to.lng,
      produce,
      kg,
      date,
      time,
    });
    navigate(`${tripPaths.results}?${search}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-17" aria-label="Find a vehicle">
      <datalist id="trip-places">
        {PLACES.map((p) => (
          <option key={p.name} value={p.name} />
        ))}
      </datalist>

      <Field data-invalid={!!errors.pickup || undefined}>
        <FieldLabel htmlFor="trip-pickup">Pick up from</FieldLabel>
        <Input
          id="trip-pickup"
          list="trip-places"
          placeholder="e.g. Farin Gada, Jos North"
          autoComplete="off"
          value={pickup}
          onChange={(e) => {
            setPickup(e.target.value);
            if (e.target.value !== MY_LOCATION) setHere(null);
          }}
          aria-invalid={!!errors.pickup || undefined}
        />
        <FieldError errors={[errors.pickup ? { message: errors.pickup } : undefined]} />
        <Button
          type="button"
          variant="link"
          onClick={locateMe}
          disabled={locating}
          className="min-h-44 w-fit justify-start px-0 text-13"
        >
          {locating ? <Spinner /> : <LocateFixedIcon aria-hidden="true" className="size-16" />}
          {locating ? 'Finding your location…' : 'Use my location'}
        </Button>
      </Field>

      <Field data-invalid={!!errors.dropoff || undefined}>
        <FieldLabel htmlFor="trip-dropoff">Take it to</FieldLabel>
        <Input
          id="trip-dropoff"
          list="trip-places"
          placeholder="e.g. Wuse, Abuja"
          autoComplete="off"
          value={dropoff}
          onChange={(e) => setDropoff(e.target.value)}
          aria-invalid={!!errors.dropoff || undefined}
        />
        <FieldError errors={[errors.dropoff ? { message: errors.dropoff } : undefined]} />
      </Field>

      <div className="grid grid-cols-2 gap-10 *:min-w-0">
        <Field>
          <FieldLabel htmlFor="trip-produce">Produce</FieldLabel>
          <NativeSelect id="trip-produce" name="produce" defaultValue={before?.produce ?? params.get('produce') ?? 'tomato'}>
            {(produceTypes.data?.data ?? [{ id: 'tomato', name: 'Tomato' }]).map((p) => (
              <NativeSelectOption key={p.id} value={p.id}>
                {p.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field data-invalid={!!errors.kg || undefined}>
          <FieldLabel htmlFor="trip-kg">Amount (kg)</FieldLabel>
          <Input
            id="trip-kg"
            name="kg"
            inputMode="numeric"
            defaultValue={String(before?.kg ?? params.get('kg') ?? '800')}
            aria-invalid={!!errors.kg || undefined}
          />
        </Field>
      </div>
      <FieldError errors={[errors.kg ? { message: errors.kg } : undefined]} className="-mt-10" />

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-10 *:min-w-0">
          <Field data-invalid={!!errors.when || undefined}>
            <FieldLabel htmlFor="trip-date">Pickup date</FieldLabel>
            <Input
              id="trip-date"
              type="date"
              min={todayInLagos()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={!!errors.when || undefined}
            />
          </Field>
          <Field data-invalid={!!errors.when || undefined}>
            <FieldLabel htmlFor="trip-time">Time</FieldLabel>
            <Input
              id="trip-time"
              type="time"
              step={900}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-invalid={!!errors.when || undefined}
            />
          </Field>
        </div>
        <FieldError errors={[errors.when ? { message: errors.when } : undefined]} />
        {!errors.when && <FieldDescription>The owner has 30 minutes to accept your trip after you pay.</FieldDescription>}
      </div>

      <Button type="submit" size="lg">
        <SearchIcon aria-hidden="true" /> Find vehicles
      </Button>
    </form>
  );
}
