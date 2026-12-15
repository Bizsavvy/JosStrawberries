import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SnowflakeIcon, TruckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api, ApiError, unwrap } from '@/lib/api';
import { SERVICE_STATES } from '@/lib/areas';
import { formatMoney } from '@/lib/format';
import { ownerPaths } from '@/lib/session';
import type { Money, UnitInput, UnitType } from '@/lib/types';
import { produceTypesQuery } from '../../farmer/coldRoomSearch';
import { LocationFields, locationErrors, locationFrom, toLocation } from './LocationFields';
import { OnboardingPage, useMe } from './OnboardingPage';
import { PhotoPicker, type Photo } from './PhotoPicker';

type FieldName =
  | 'name' | 'address' | 'lga' | 'capacityKg' | 'price' | 'vehicleType' | 'plateNumber'
  | 'baseFee' | 'pricePerKm' | 'serviceStates' | 'produceTypeIds' | 'photos' | 'form';
type Errors = Partial<Record<FieldName, string>>;

const naira = (text: string) => Number(text.replace(/[,\s₦]/g, ''));
const kobo = (n: number): Money => ({ amount: Math.round(n * 100), currency: 'NGN' });

// Figma "Owner / 6 First unit" (step 4 of 4). Price preview: DD-026.
// Also used, without steps, for "Add another unit".
export function UnitFormPage({ mode }: { mode: 'onboarding' | 'new' }) {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const produceTypes = useQuery(produceTypesQuery());
  const profile = me.ownerProfile;

  const [type, setType] = useState<UnitType>(profile?.unitTypes === 'MOBILE' ? 'MOBILE' : 'STATIONARY');
  const [name, setName] = useState('');
  const [location, setLocation] = useState(() => locationFrom(profile?.location));
  const [capacity, setCapacity] = useState('');
  const [price, setPrice] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [baseFee, setBaseFee] = useState('');
  const [pricePerKm, setPricePerKm] = useState('');
  const [serviceStates, setServiceStates] = useState<string[]>(profile?.location.state ? [profile.location.state] : []);
  const [produce, setProduce] = useState<string[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Errors>({});

  const isRoom = type === 'STATIONARY';
  // An error goes away as soon as its field changes.
  const clear = (...fields: FieldName[]) =>
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !fields.includes(k as FieldName))));
  const kind = isRoom ? 'cold room' : 'vehicle';

  const create = useMutation({
    mutationFn: (body: UnitInput) => unwrap(api.POST('/owner/units', { body })),
    onSuccess: async (unit, body) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['me'] }),
        queryClient.invalidateQueries({ queryKey: ['owner', 'units'] }),
      ]);
      navigate(body.draft ? ownerPaths.home : ownerPaths.inReview(unit.id));
    },
    onError: (error) =>
      setErrors(
        error instanceof ApiError && error.status === 422
          ? error.fieldErrors
          : { form: `We could not save your ${kind}. Check your internet connection and try again.` },
      ),
  });

  function submit(draft: boolean) {
    const kg = naira(capacity);
    const loc = toLocation(location);
    const next: Errors = {
      name: name.trim().length < 2 ? `Enter a name farmers will see, like ${isRoom ? 'Cold Room A' : 'Reefer Van 1'}.` : undefined,
      capacityKg: !(kg > 0) ? (isRoom ? 'Enter the space in kg, like 5000.' : 'Enter how much it can carry, in kg.') : undefined,
      produceTypeIds: produce.length === 0 ? 'Choose at least one kind of produce.' : undefined,
      photos: photos.some((p) => p.state === 'uploading') ? 'Wait for the photos to finish uploading.' : undefined,
    };
    if (!draft) {
      Object.assign(next, locationErrors(location));
      if (isRoom) {
        if (!(naira(price) > 0)) next.price = 'Enter your price per kg a day, like 20.';
      } else {
        if (vehicleType.trim().length < 2) next.vehicleType = 'Enter the kind of vehicle, like Reefer van.';
        if (plateNumber.trim().length < 4) next.plateNumber = 'Enter the plate number, like PL 123 JOS.';
        if (!(naira(baseFee) >= 0) || baseFee.trim() === '') next.baseFee = 'Enter the fee for every trip, like 15000.';
        if (!(naira(pricePerKm) > 0)) next.pricePerKm = 'Enter your price per km, like 500.';
        if (serviceStates.length === 0) next.serviceStates = 'Choose at least one state.';
      }
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    const body: UnitInput = {
      type,
      name: name.trim(),
      photos: photos.filter((p) => p.url).map((p) => p.url!),
      produceTypeIds: produce,
      capacityKg: kg,
      draft,
    };
    if (isRoom && loc && naira(price) > 0) {
      body.stationary = { location: loc, pricePerKgPerDay: kobo(naira(price)) };
    }
    if (!isRoom && loc && vehicleType.trim() && plateNumber.trim() && naira(pricePerKm) > 0) {
      body.mobile = {
        vehicleType: vehicleType.trim(),
        plateNumber: plateNumber.trim().toUpperCase(),
        baseLocation: loc,
        serviceStates,
        baseFee: kobo(naira(baseFee) || 0),
        pricePerKm: kobo(naira(pricePerKm)),
      };
    }
    create.mutate(body);
  }

  const preview = isRoom
    ? naira(price) > 0 &&
      `At ${formatMoney(kobo(naira(price)))}, 500 kg for 7 days costs a farmer ${formatMoney(kobo(500 * 7 * naira(price)))}.`
    : naira(pricePerKm) > 0 &&
      `A 20 km trip costs a farmer ${formatMoney(kobo((naira(baseFee) || 0) + 20 * naira(pricePerKm)))}: the trip fee plus 20 km.`;

  const busy = create.isPending;
  const field = (n: FieldName) => ({ 'data-invalid': !!errors[n] || undefined });
  const invalid = (n: FieldName) => !!errors[n] || undefined;
  const err = (n: FieldName) => <FieldError errors={[errors[n] ? { message: errors[n]! } : undefined]} />;

  return (
    <OnboardingPage
      step={mode === 'onboarding' ? 4 : undefined}
      back={mode === 'onboarding' ? ownerPaths.payout : ownerPaths.home}
      title={mode === 'onboarding' ? 'Add your first unit' : 'Add a unit'}
      intro={
        mode === 'onboarding'
          ? `Start with one ${kind}. You can add more later.`
          : 'Farmers can book it after we check it.'
      }
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : 'Send for review'}
          </Button>
          <Button type="button" variant="ghost" size="lg" disabled={busy} onClick={() => submit(true)}>
            Save as draft
          </Button>
        </>
      }
    >
      <ToggleGroup
        type="single"
        variant="segment"
        value={type}
        onValueChange={(v) => {
          if (!v) return;
          setType(v as UnitType);
          setErrors({});
        }}
        aria-label="Kind of unit"
      >
        <ToggleGroupItem value="STATIONARY">
          <SnowflakeIcon aria-hidden="true" /> Cold room
        </ToggleGroupItem>
        <ToggleGroupItem value="MOBILE">
          <TruckIcon aria-hidden="true" /> Vehicle
        </ToggleGroupItem>
      </ToggleGroup>

      <div className="flex flex-col gap-17">
        <Field {...field('name')}>
          <FieldLabel htmlFor="unit-name">{isRoom ? 'Unit name' : 'Vehicle name'}</FieldLabel>
          <Input id="unit-name" value={name} onChange={(e) => { setName(e.target.value); clear('name'); }} aria-invalid={invalid('name')} />
          {errors.name ? (
            err('name')
          ) : (
            <FieldDescription>Farmers see this name. For example: {isRoom ? 'Cold Room A' : 'Reefer Van 1'}.</FieldDescription>
          )}
        </Field>

        {!isRoom && (
          <div className="grid grid-cols-2 gap-10 *:min-w-0">
            <Field {...field('vehicleType')}>
              <FieldLabel htmlFor="unit-vehicle-type">Kind of vehicle</FieldLabel>
              <Input
                id="unit-vehicle-type"
                placeholder="Reefer van"
                value={vehicleType}
                onChange={(e) => { setVehicleType(e.target.value); clear('vehicleType'); }}
                aria-invalid={invalid('vehicleType')}
              />
            </Field>
            <Field {...field('plateNumber')}>
              <FieldLabel htmlFor="unit-plate">Plate number</FieldLabel>
              <Input
                id="unit-plate"
                placeholder="PL 123 JOS"
                autoCapitalize="characters"
                value={plateNumber}
                onChange={(e) => { setPlateNumber(e.target.value); clear('plateNumber'); }}
                aria-invalid={invalid('plateNumber')}
              />
            </Field>
          </div>
        )}
        {!isRoom && (errors.vehicleType || errors.plateNumber) && (
          <FieldError className="-mt-10" errors={[{ message: (errors.vehicleType ?? errors.plateNumber)! }]} />
        )}

        <LocationFields
          idPrefix="unit"
          label={isRoom ? 'Address' : 'Where the vehicle is parked'}
          value={location}
          onChange={(v) => {
            setLocation(v);
            clear('address', 'lga');
          }}
          errors={errors}
        />

        <div className="grid grid-cols-2 gap-10 *:min-w-0">
          <Field {...field('capacityKg')}>
            <FieldLabel htmlFor="unit-capacity">{isRoom ? 'Space (kg)' : 'Carries (kg)'}</FieldLabel>
            <Input
              id="unit-capacity"
              inputMode="numeric"
              placeholder={isRoom ? '5000' : '3000'}
              value={capacity}
              onChange={(e) => { setCapacity(e.target.value); clear('capacityKg'); }}
              aria-invalid={invalid('capacityKg')}
            />
          </Field>
          {isRoom ? (
            <Field {...field('price')}>
              <FieldLabel htmlFor="unit-price">₦ per kg a day</FieldLabel>
              <Input
                id="unit-price"
                inputMode="decimal"
                placeholder="20"
                value={price}
                onChange={(e) => { setPrice(e.target.value); clear('price'); }}
                aria-invalid={invalid('price')}
              />
            </Field>
          ) : (
            <Field {...field('pricePerKm')}>
              <FieldLabel htmlFor="unit-per-km">₦ per km</FieldLabel>
              <Input
                id="unit-per-km"
                inputMode="decimal"
                placeholder="500"
                value={pricePerKm}
                onChange={(e) => { setPricePerKm(e.target.value); clear('pricePerKm'); }}
                aria-invalid={invalid('pricePerKm')}
              />
            </Field>
          )}
        </div>
        {(errors.capacityKg || errors.price || errors.pricePerKm) && (
          <FieldError className="-mt-10" errors={[{ message: (errors.capacityKg ?? errors.price ?? errors.pricePerKm)! }]} />
        )}

        {!isRoom && (
          <Field {...field('baseFee')}>
            <FieldLabel htmlFor="unit-base-fee">Trip fee (₦)</FieldLabel>
            <Input
              id="unit-base-fee"
              inputMode="decimal"
              placeholder="15000"
              value={baseFee}
              onChange={(e) => { setBaseFee(e.target.value); clear('baseFee'); }}
              aria-invalid={invalid('baseFee')}
            />
            {errors.baseFee ? err('baseFee') : <FieldDescription>The fee for every trip, before the price per km.</FieldDescription>}
          </Field>
        )}

        {preview && <p className="text-13 text-muted-foreground">{preview}</p>}

        {!isRoom && (
          <fieldset className="flex flex-col gap-10">
            <legend className="pb-10 text-16 font-medium">States it goes to</legend>
            <ToggleGroup type="multiple" value={serviceStates} onValueChange={(v) => { setServiceStates(v); clear('serviceStates'); }} aria-label="States it goes to">
              {SERVICE_STATES.map((s) => (
                <ToggleGroupItem key={s} value={s}>
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {err('serviceStates')}
          </fieldset>
        )}

        <fieldset className="flex flex-col gap-10">
          <legend className="pb-10 text-16 font-medium">Produce it can take</legend>
          <ToggleGroup type="multiple" value={produce} onValueChange={(v) => { setProduce(v); clear('produceTypeIds'); }} aria-label="Produce it can take">
            {(produceTypes.data?.data ?? []).map((p) => (
              <ToggleGroupItem key={p.id} value={p.id}>
                {p.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {err('produceTypeIds')}
        </fieldset>

        <fieldset className="flex flex-col gap-10">
          <legend className="pb-10 text-16 font-medium">Photos</legend>
          <PhotoPicker photos={photos} onChange={(u) => { setPhotos(u); clear('photos'); }} />
          {err('photos')}
        </fieldset>
      </div>
    </OnboardingPage>
  );
}
