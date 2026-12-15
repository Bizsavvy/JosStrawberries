import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { LocateFixedIcon, SearchIcon, ShieldCheckIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { addDays, daysBetween, formatDay, todayInLagos } from '@/lib/format';
import { PLACES, findPlace } from '@/lib/places';
import { FarmerPage } from './FarmerLayout';
import { paths, produceTypesQuery, searchToParams } from './coldRoomSearch';

type UnitType = 'STATIONARY' | 'MOBILE';
type Errors = Partial<Record<'place' | 'kg' | 'from' | 'to', string>>;

const MY_LOCATION = 'My location';

// Farmer search. Design: Figma "Farmer app" → "Farmer / Search".
// The landing page and the results screen send their values here in the URL.
export function FarmerSearchPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const produceTypes = useQuery(produceTypesQuery());

  const tomorrow = addDays(todayInLagos(), 1);
  const [unitType, setUnitType] = useState<UnitType>(params.get('type') === 'MOBILE' ? 'MOBILE' : 'STATIONARY');
  const [place, setPlace] = useState(params.get('place') ?? '');
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(() => {
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    return params.get('lat') && !findPlace(params.get('place') ?? '') ? { lat, lng } : null;
  });
  const [locating, setLocating] = useState(false);
  const [from, setFrom] = useState(params.get('from') ?? tomorrow);
  const [to, setTo] = useState(params.get('to') ?? addDays(params.get('from') ?? tomorrow, 7));
  const [errors, setErrors] = useState<Errors>({});

  const days = daysBetween(from, to);

  function locateMe() {
    if (!('geolocation' in navigator)) {
      setErrors((e) => ({ ...e, place: 'Your phone did not share its location. Choose a place from the list.' }));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setPlace(MY_LOCATION);
        setErrors((e) => ({ ...e, place: undefined }));
      },
      () => {
        setLocating(false);
        setErrors((e) => ({ ...e, place: 'Your phone did not share its location. Choose a place from the list.' }));
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const kg = Number(String(form.get('kg') ?? '').replace(/,/g, ''));
    const produce = String(form.get('produce') ?? '');
    const found = place === MY_LOCATION ? null : findPlace(place);
    const coords = found ?? (place === MY_LOCATION ? here : null);

    const next: Errors = {};
    if (!coords) next.place = 'Choose a place from the list, or use your location.';
    if (!(kg > 0)) next.kg = 'Enter the amount in kg, like 500.';
    if (from < todayInLagos()) next.from = 'Choose today or a later date.';
    if (days < 1) next.to = 'Choose a date after the drop-off date.';
    setErrors(next);
    if (Object.keys(next).length > 0 || !coords) return;

    const search = searchToParams({
      place: found?.name ?? MY_LOCATION,
      lat: coords.lat,
      lng: coords.lng,
      produce,
      kg,
      from,
      to,
      radiusKm: 50,
    });
    navigate(`${paths.results}?${search}`);
  }

  return (
    <FarmerPage withTabBar>
      <div className="flex flex-col gap-6">
        <h1 className="text-26 font-bold">Find cold storage</h1>
        <p className="text-16 text-muted-foreground">
          Store your produce near your farm, or book a vehicle to carry it to market.
        </p>
      </div>

      <div className="flex flex-col gap-17 rounded-17 bg-surface p-17">
        <ToggleGroup
          type="single"
          variant="segment"
          value={unitType}
          onValueChange={(v) => v && setUnitType(v as UnitType)}
          aria-label="What do you need?"
        >
          <ToggleGroupItem value="STATIONARY">
            <SnowflakeIcon aria-hidden="true" /> Cold room
          </ToggleGroupItem>
          <ToggleGroupItem value="MOBILE">
            <TruckIcon aria-hidden="true" /> Vehicle
          </ToggleGroupItem>
        </ToggleGroup>

        {unitType === 'MOBILE' ? (
          <div role="status" className="flex flex-col gap-4 rounded-10 bg-field p-17">
            <p className="text-16 font-semibold">Vehicle booking is coming soon</p>
            <p className="text-13 text-muted-foreground">For now, you can find a cold room near your farm.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-17" aria-label="Find a cold room">
            <Field data-invalid={!!errors.place || undefined}>
              <FieldLabel htmlFor="search-place">Where is your produce?</FieldLabel>
              <Input
                id="search-place"
                name="place"
                list="search-places"
                placeholder="e.g. Bukuru, Jos South"
                autoComplete="off"
                value={place}
                onChange={(e) => {
                  setPlace(e.target.value);
                  if (e.target.value !== MY_LOCATION) setHere(null);
                }}
                aria-invalid={!!errors.place || undefined}
              />
              <datalist id="search-places">
                {PLACES.map((p) => (
                  <option key={p.name} value={p.name} />
                ))}
              </datalist>
              <FieldError errors={[errors.place ? { message: errors.place } : undefined]} />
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

            <div className="grid grid-cols-2 gap-10 *:min-w-0">
              <Field>
                <FieldLabel htmlFor="search-produce">Produce</FieldLabel>
                <NativeSelect id="search-produce" name="produce" defaultValue={params.get('produce') ?? 'tomato'}>
                  {(produceTypes.data?.data ?? [{ id: 'tomato', name: 'Tomato' }]).map((p) => (
                    <NativeSelectOption key={p.id} value={p.id}>
                      {p.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field data-invalid={!!errors.kg || undefined}>
                <FieldLabel htmlFor="search-kg">Amount (kg)</FieldLabel>
                <Input
                  id="search-kg"
                  name="kg"
                  inputMode="numeric"
                  defaultValue={params.get('kg') ?? '500'}
                  aria-invalid={!!errors.kg || undefined}
                />
              </Field>
            </div>
            <FieldError errors={[errors.kg ? { message: errors.kg } : undefined]} className="-mt-10" />

            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-10 *:min-w-0">
                <Field data-invalid={!!errors.from || undefined}>
                  <FieldLabel htmlFor="search-from">From</FieldLabel>
                  <Input
                    id="search-from"
                    type="date"
                    min={todayInLagos()}
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      if (e.target.value && daysBetween(e.target.value, to) < 1) setTo(addDays(e.target.value, 7));
                    }}
                    aria-invalid={!!errors.from || undefined}
                  />
                </Field>
                <Field data-invalid={!!errors.to || undefined}>
                  <FieldLabel htmlFor="search-to">To</FieldLabel>
                  <Input
                    id="search-to"
                    type="date"
                    min={from ? addDays(from, 1) : undefined}
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    aria-invalid={!!errors.to || undefined}
                  />
                </Field>
              </div>
              <FieldError errors={[errors.from ? { message: errors.from } : errors.to ? { message: errors.to } : undefined]} />
              {days >= 1 && (
                <FieldDescription>
                  {days} {days === 1 ? 'day' : 'days'}. Collect your produce on {formatDay(to)}.
                </FieldDescription>
              )}
            </div>

            <Button type="submit" size="lg">
              <SearchIcon aria-hidden="true" /> Find cold rooms
            </Button>
          </form>
        )}
      </div>

      <p className="flex gap-10 text-13 text-muted-foreground">
        <ShieldCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
        You pay online. We hold your money and pay the owner only when the job is done.
      </p>
    </FarmerPage>
  );
}
