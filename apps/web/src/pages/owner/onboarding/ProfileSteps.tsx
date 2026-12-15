import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleCheckIcon, CircleIcon, PackageIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { ownerPaths } from '@/lib/session';
import type { OwnerProfileInput, OwnerUnitTypes } from '@/lib/types';
import { cn } from '@/lib/utils';
import { LocationFields, locationErrors, locationFrom, toLocation } from './LocationFields';
import { OnboardingPage, useMe } from './OnboardingPage';

// The choice from step 2 waits here until the business details are saved with it.
const UNIT_TYPES_KEY = 'jsg.onboarding.unitTypes';
const savedUnitTypes = () => sessionStorage.getItem(UNIT_TYPES_KEY) as OwnerUnitTypes | null;

const CHOICES: { value: OwnerUnitTypes; title: string; description: string; icon: typeof SnowflakeIcon }[] = [
  { value: 'STATIONARY', title: 'Cold rooms', description: 'Rooms where farmers store produce for days or weeks.', icon: SnowflakeIcon },
  { value: 'MOBILE', title: 'Refrigerated vehicles', description: 'Vans or trucks that carry produce cold to market.', icon: TruckIcon },
  { value: 'BOTH', title: 'Both', description: 'I have cold rooms and refrigerated vehicles.', icon: PackageIcon },
];

// Figma "Owner / 3 What do you have" (step 2 of 4). Choice cards: DD-024.
export function UnitTypesStep() {
  const me = useMe();
  const navigate = useNavigate();
  const [choice, setChoice] = useState<OwnerUnitTypes | null>(savedUnitTypes() ?? me.ownerProfile?.unitTypes ?? null);
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice) {
      setError('Choose what you want to list.');
      return;
    }
    sessionStorage.setItem(UNIT_TYPES_KEY, choice);
    navigate(ownerPaths.business);
  }

  return (
    <OnboardingPage
      step={2}
      back={ownerPaths.verify}
      title="What do you have?"
      intro="Choose what you want to list. You can add the other kind later."
      onSubmit={onSubmit}
      actions={
        <Button type="submit" size="lg">
          Continue
        </Button>
      }
    >
      <fieldset className="flex flex-col gap-10" aria-describedby={error ? 'unit-types-error' : undefined}>
        <legend className="sr-only">What do you have?</legend>
        {CHOICES.map((c) => {
          const checked = choice === c.value;
          const Icon = c.icon;
          return (
            <label
              key={c.value}
              className={cn(
                'flex cursor-pointer items-center gap-17 rounded-17 border-2 p-17 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                checked ? 'border-primary bg-primary-soft' : 'border-transparent bg-surface hover:bg-surface-high',
              )}
            >
              <input
                type="radio"
                name="unitTypes"
                value={c.value}
                checked={checked}
                onChange={() => {
                  setChoice(c.value);
                  setError(undefined);
                }}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-27 shrink-0 text-brand-500" />
              <span className="flex flex-1 flex-col gap-4">
                <span className="text-16 font-semibold">{c.title}</span>
                <span className="text-13 text-muted-foreground">{c.description}</span>
              </span>
              {checked ? (
                <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-primary-strong" />
              ) : (
                <CircleIcon aria-hidden="true" className="size-20 shrink-0 text-muted-foreground" />
              )}
            </label>
          );
        })}
      </fieldset>
      {error && (
        <p id="unit-types-error" role="alert" className="-mt-10 text-13 text-danger-strong">
          {error}
        </p>
      )}
    </OnboardingPage>
  );
}

// Figma "Owner / 4 Business details" (step 3 of 4).
export function BusinessStep() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profile = me.ownerProfile;
  const unitTypes = savedUnitTypes() ?? profile?.unitTypes;
  const [businessName, setBusinessName] = useState(profile?.businessName ?? '');
  const [location, setLocation] = useState(() => locationFrom(profile?.location));
  const [errors, setErrors] = useState<{ businessName?: string; address?: string; lga?: string; form?: string }>({});

  const save = useMutation({
    mutationFn: (body: OwnerProfileInput) =>
      unwrap(api.PUT('/owner/profile', { body })),
    onSuccess: async () => {
      sessionStorage.removeItem(UNIT_TYPES_KEY);
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      navigate(ownerPaths.payout);
    },
    onError: (error) =>
      setErrors(
        error instanceof ApiError && error.status === 422
          ? error.fieldErrors
          : { form: 'We could not save your details. Check your internet connection and try again.' },
      ),
  });

  if (!unitTypes) return <Navigate to={ownerPaths.unitTypes} replace />;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = {
      businessName: businessName.trim().length < 2 ? 'Enter your business name.' : undefined,
      ...locationErrors(location),
    };
    setErrors(next);
    const loc = toLocation(location);
    if (Object.values(next).some(Boolean) || !loc || !unitTypes) return;
    save.mutate({ businessName: businessName.trim(), unitTypes, location: loc });
  }

  return (
    <OnboardingPage
      step={3}
      back={ownerPaths.unitTypes}
      title="Tell us about your business"
      intro="Farmers see your business name on every unit you list."
      onSubmit={onSubmit}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {save.isPending ? 'Saving…' : 'Continue'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        <Field data-invalid={!!errors.businessName || undefined}>
          <FieldLabel htmlFor="business-name">Business name</FieldLabel>
          <Input
            id="business-name"
            autoComplete="organization"
            placeholder="Plateau Cold Hub"
            value={businessName}
            onChange={(e) => {
              setBusinessName(e.target.value);
              setErrors((x) => ({ ...x, businessName: undefined }));
            }}
            aria-invalid={!!errors.businessName || undefined}
          />
          <FieldError errors={[errors.businessName ? { message: errors.businessName } : undefined]} />
        </Field>
        <LocationFields
          idPrefix="business"
          label="Business address"
          value={location}
          onChange={(v) => {
            setLocation(v);
            setErrors((x) => ({ ...x, address: undefined, lga: undefined }));
          }}
          errors={errors}
        />
      </div>
    </OnboardingPage>
  );
}
