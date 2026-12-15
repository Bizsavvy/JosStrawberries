import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlertIcon, CircleCheckIcon, ShieldCheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { api, unwrap } from '@/lib/api';
import { ownerPaths } from '@/lib/session';
import type { PayoutAccountInput } from '@/lib/types';
import { OnboardingPage, useMe } from './OnboardingPage';

// Figma "Owner / 5 Payout account" (step 3 of 4). Account name check: DD-025.
export function PayoutStep() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saved = me.ownerProfile?.payoutAccount;
  const [bankCode, setBankCode] = useState(saved?.bankCode ?? '');
  const [accountNumber, setAccountNumber] = useState('');
  const [errors, setErrors] = useState<{ bankCode?: string; accountNumber?: string; form?: string }>({});

  const banks = useQuery({
    queryKey: ['banks'],
    queryFn: () => unwrap(api.GET('/banks')),
    staleTime: Infinity,
  });

  // Look the name up as soon as the bank and all 10 digits are in.
  const ready = !!bankCode && /^\d{10}$/.test(accountNumber);
  const resolved = useQuery({
    queryKey: ['payout-account', 'resolve', bankCode, accountNumber],
    queryFn: () => unwrap(api.POST('/owner/payout-account/resolve', { body: { bankCode, accountNumber } })),
    enabled: ready,
    retry: false,
    staleTime: Infinity,
  });

  const save = useMutation({
    mutationFn: (body: PayoutAccountInput) => unwrap(api.PUT('/owner/payout-account', { body })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      navigate(ownerPaths.firstUnit);
    },
    onError: () => setErrors({ form: 'We could not save your account. Check your internet connection and try again.' }),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = {
      bankCode: bankCode ? undefined : 'Choose your bank.',
      accountNumber: /^\d{10}$/.test(accountNumber) ? undefined : 'Enter your 10-digit account number.',
      form:
        ready && resolved.isError
          ? 'We could not find this account. Check the bank and the account number.'
          : ready && resolved.isPending
            ? 'We are still checking your account. Wait a moment.'
            : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !resolved.data) return;
    save.mutate({ bankCode, accountNumber });
  }

  return (
    <OnboardingPage
      step={3}
      back={ownerPaths.business}
      title="Where should we pay you?"
      intro="We send your money here when each job is done, minus our commission."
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
            {save.isPending ? 'Saving…' : 'Save and continue'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        {saved && (
          <p className="rounded-10 bg-surface p-10 text-13 text-muted-foreground">
            Saved: {saved.bankName}, account ending {saved.accountNumberLast4}. Enter a new account to change it.
          </p>
        )}
        <Field data-invalid={!!errors.bankCode || undefined}>
          <FieldLabel htmlFor="payout-bank">Bank</FieldLabel>
          <NativeSelect
            id="payout-bank"
            value={bankCode}
            onChange={(e) => {
              setBankCode(e.target.value);
              setErrors({});
            }}
            disabled={banks.isPending}
            aria-invalid={!!errors.bankCode || undefined}
          >
            <NativeSelectOption value="" disabled>
              {banks.isPending ? 'Loading banks…' : 'Choose your bank'}
            </NativeSelectOption>
            {banks.data?.data.map((b) => (
              <NativeSelectOption key={b.code} value={b.code}>
                {b.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {banks.isError ? (
            <FieldError errors={[{ message: 'We could not load the banks. Reload the page to try again.' }]} />
          ) : (
            <FieldError errors={[errors.bankCode ? { message: errors.bankCode } : undefined]} />
          )}
        </Field>
        <Field data-invalid={!!errors.accountNumber || undefined}>
          <FieldLabel htmlFor="payout-number">Account number</FieldLabel>
          <Input
            id="payout-number"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            placeholder="10 digits"
            value={accountNumber}
            onChange={(e) => {
              setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
              setErrors({});
            }}
            aria-invalid={!!errors.accountNumber || undefined}
          />
          <FieldError errors={[errors.accountNumber ? { message: errors.accountNumber } : undefined]} />
        </Field>

        {ready && (
          <div aria-live="polite">
            {resolved.isPending ? (
              <p className="flex items-center gap-10 rounded-17 bg-surface p-17 text-13 text-muted-foreground">
                <Spinner /> Checking the account…
              </p>
            ) : resolved.isError ? (
              <p className="flex gap-10 rounded-17 bg-danger-soft p-17 text-13 text-danger-strong">
                <CircleAlertIcon aria-hidden="true" className="size-20 shrink-0" />
                We could not find this account. Check the bank and the account number.
              </p>
            ) : (
              <div className="flex items-center gap-10 rounded-17 bg-success-soft p-17">
                <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-success-strong" />
                <div>
                  <p className="text-16 font-semibold">{resolved.data.accountName}</p>
                  <p className="text-13 text-success-strong">Check that this is your account name.</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="flex gap-10 text-13 text-muted-foreground">
        <ShieldCheckIcon aria-hidden="true" className="size-20 shrink-0 text-brand-500" />
        After you save, we only show the last 4 digits of your account number.
      </p>
    </OnboardingPage>
  );
}
