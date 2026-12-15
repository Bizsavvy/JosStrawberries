import { useState } from 'react';
import { LocateFixedIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { AREAS, STATES, findLga } from '@/lib/areas';
import type { Location } from '@/lib/types';

export interface LocationValue {
  address: string;
  state: string;
  lga: string;
  coords: { lat: number; lng: number } | null;
  /** phone: the owner shared it now. saved: it came with an earlier address in this LGA. */
  coordsFrom: 'phone' | 'saved' | null;
  coordsLga: string;
}

export const locationFrom = (l?: Location): LocationValue => ({
  address: l?.address ?? '',
  state: l?.state && AREAS[l.state] ? l.state : 'Plateau',
  lga: l?.lga ?? '',
  coords: l ? { lat: l.lat, lng: l.lng } : null,
  coordsFrom: l ? 'saved' : null,
  coordsLga: l?.lga ?? '',
});

/** Address, state and LGA as the API's Location. Without the phone's location we use the LGA's centre. */
export function toLocation(v: LocationValue): Location | null {
  const centre = findLga(v.state, v.lga);
  // Saved coordinates only count while the LGA is the same. Otherwise use the LGA's centre.
  const exact = v.coords && (v.coordsFrom === 'phone' || v.coordsLga === v.lga) ? v.coords : null;
  const point = exact ?? centre;
  if (!point || v.address.trim().length < 3 || !centre) return null;
  return { lat: point.lat, lng: point.lng, address: v.address.trim(), state: v.state, lga: v.lga };
}

export function locationErrors(v: LocationValue) {
  return {
    address: v.address.trim().length < 3 ? 'Enter the street address, like 12 Ahmadu Bello Way.' : undefined,
    lga: !findLga(v.state, v.lga) ? 'Choose the local government area.' : undefined,
  };
}

/** Address with "Use my location", then state and LGA side by side (Figma "Owner / 4 Business details"). */
export function LocationFields({
  idPrefix,
  label,
  value,
  onChange,
  errors,
}: {
  idPrefix: string;
  label: string;
  value: LocationValue;
  onChange: (v: LocationValue) => void;
  errors: { address?: string; lga?: string };
}) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string>();

  function locateMe() {
    if (!('geolocation' in navigator)) {
      setGeoError('Your phone did not share its location. Choose the state and LGA instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setGeoError(undefined);
        onChange({ ...value, coords: { lat: pos.coords.latitude, lng: pos.coords.longitude }, coordsFrom: 'phone', coordsLga: value.lga });
      },
      () => {
        setLocating(false);
        setGeoError('Your phone did not share its location. Choose the state and LGA instead.');
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  return (
    <>
      <Field data-invalid={!!errors.address || undefined}>
        <FieldLabel htmlFor={`${idPrefix}-address`}>{label}</FieldLabel>
        <Input
          id={`${idPrefix}-address`}
          autoComplete="street-address"
          placeholder="12 Ahmadu Bello Way"
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
          aria-invalid={!!errors.address || undefined}
        />
        <FieldError errors={[errors.address ? { message: errors.address } : undefined]} />
        <Button
          type="button"
          variant="link"
          onClick={locateMe}
          disabled={locating}
          className="min-h-44 w-fit justify-start px-0 text-13"
        >
          {locating ? <Spinner /> : <LocateFixedIcon aria-hidden="true" className="size-16" />}
          {locating ? 'Finding your location…' : value.coordsFrom === 'phone' ? 'Update my location' : 'Use my location'}
        </Button>
        {geoError ? (
          <FieldError errors={[{ message: geoError }]} />
        ) : (
          value.coordsFrom === 'phone' && <FieldDescription>We saved your location, so farmers see the right distance.</FieldDescription>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-10 *:min-w-0">
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-state`}>State</FieldLabel>
          <NativeSelect
            id={`${idPrefix}-state`}
            value={value.state}
            onChange={(e) => onChange({ ...value, state: e.target.value, lga: '' })}
          >
            {STATES.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {s}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field data-invalid={!!errors.lga || undefined}>
          <FieldLabel htmlFor={`${idPrefix}-lga`}>LGA</FieldLabel>
          <NativeSelect
            id={`${idPrefix}-lga`}
            value={value.lga}
            onChange={(e) => onChange({ ...value, lga: e.target.value })}
            aria-invalid={!!errors.lga || undefined}
          >
            <NativeSelectOption value="" disabled>
              Choose
            </NativeSelectOption>
            {(AREAS[value.state] ?? []).map((l) => (
              <NativeSelectOption key={l.name} value={l.name}>
                {l.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <FieldError errors={[errors.lga ? { message: errors.lga } : undefined]} className="-mt-10" />
    </>
  );
}
