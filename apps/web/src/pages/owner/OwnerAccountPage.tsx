import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, LandmarkIcon, MailIcon, MapPinIcon, PhoneIcon, StoreIcon, UserRoundIcon } from 'lucide-react';
import { toast } from 'sonner';
import { AccountGroup, AccountHeader, AccountRow, EditDetailsSheet, LogOutGroup } from '@/components/account';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatPhone } from '@/lib/phone';
import { ownerPaths } from '@/lib/session';
import type { OwnerProfile } from '@/lib/types';
import { HelpGroup } from '../farmer/FarmerAccountPage';
import { OwnerPage } from './OwnerLayout';
import { LocationFields, locationErrors, locationFrom, toLocation } from './onboarding/LocationFields';
import { useMe } from './onboarding/OnboardingPage';

/** The owner's account, reached from the initials button on Owner Home (DD-029). */
export function OwnerAccountPage() {
  const me = useMe();
  const user = me.user;
  const profile = me.ownerProfile;
  const payout = profile?.payoutAccount;
  const [editing, setEditing] = useState<'details' | 'business' | null>(null);

  return (
    <OwnerPage>
      <div className="flex items-center gap-6">
        <Button asChild variant="ghost" size="icon" className="-ml-10">
          <Link to={ownerPaths.home} aria-label="Back to home">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h1 className="text-26 font-bold">Account</h1>
      </div>

      <AccountHeader user={user} />

      <AccountGroup title="Your details">
        <AccountRow icon={UserRoundIcon} label="Name" value={user.fullName} onClick={() => setEditing('details')} />
        <AccountRow icon={PhoneIcon} label="Phone" value={formatPhone(user.phone)} />
        <AccountRow icon={MailIcon} label="Email" value={user.email ?? 'Add an email'} onClick={() => setEditing('details')} />
      </AccountGroup>

      {profile && (
        <AccountGroup title="Your business">
          <AccountRow icon={StoreIcon} label="Business name" value={profile.businessName} onClick={() => setEditing('business')} />
          <AccountRow
            icon={MapPinIcon}
            label="Business address"
            value={[profile.location.address, profile.location.lga, profile.location.state].filter(Boolean).join(', ')}
            onClick={() => setEditing('business')}
          />
          {payout && (
            <AccountRow
              icon={LandmarkIcon}
              label="Payout account"
              value={`${payout.bankName} ···· ${payout.accountNumberLast4} · ${payout.accountName}`}
            />
          )}
        </AccountGroup>
      )}

      <HelpGroup />
      <LogOutGroup />

      <EditDetailsSheet user={user} open={editing === 'details'} onOpenChange={(o) => setEditing(o ? 'details' : null)} />
      {profile && (
        <Sheet open={editing === 'business'} onOpenChange={(o) => setEditing(o ? 'business' : null)}>
          <SheetContent side="bottom" className="mx-auto max-w-[560px]">
            {editing === 'business' && <BusinessForm profile={profile} onDone={() => setEditing(null)} />}
          </SheetContent>
        </Sheet>
      )}
    </OwnerPage>
  );
}

type BusinessErrors = { businessName?: string; address?: string; lga?: string; form?: string };

function BusinessForm({ profile, onDone }: { profile: OwnerProfile; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [location, setLocation] = useState(() => locationFrom(profile.location));
  const [errors, setErrors] = useState<BusinessErrors>({});

  const save = useMutation({
    mutationFn: (body: Pick<OwnerProfile, 'businessName' | 'unitTypes' | 'location'>) =>
      unwrap(api.PUT('/owner/profile', { body })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success('Business details saved');
      onDone();
    },
    onError: (error) =>
      setErrors(
        error instanceof ApiError && error.status === 422
          ? error.fieldErrors
          : { form: 'We could not save your business details. Check your internet connection and try again.' },
      ),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: BusinessErrors = {
      businessName: businessName.trim().length < 2 ? 'Enter your business name.' : undefined,
      ...locationErrors(location),
    };
    setErrors(next);
    const loc = toLocation(location);
    if (Object.values(next).some(Boolean) || !loc) return;
    save.mutate({ businessName: businessName.trim(), unitTypes: profile.unitTypes, location: loc });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="contents">
      <SheetHeader>
        <SheetTitle>Your business</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-17">
        <Field data-invalid={!!errors.businessName || undefined}>
          <FieldLabel htmlFor="account-business-name">Business name</FieldLabel>
          <Input
            id="account-business-name"
            autoComplete="organization"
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
          idPrefix="account-business"
          label="Business address"
          value={location}
          onChange={(v) => {
            setLocation(v);
            setErrors((x) => ({ ...x, address: undefined, lga: undefined }));
          }}
          errors={errors}
        />
      </SheetBody>
      <SheetFooter>
        {errors.form && (
          <p role="alert" className="text-13 text-danger-strong">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending && <Spinner aria-hidden="true" />}
          {save.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </SheetFooter>
    </form>
  );
}
