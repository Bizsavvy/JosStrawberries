import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { ownerPaths } from '@/lib/session';
import { OwnerPage } from './OwnerLayout';

/** "sg 7k2p9", "7K2P9" and "SG-7K2P9" all become "SG-7K2P9". */
export function normaliseCode(input: string) {
  const plain = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = plain.startsWith('SG') ? plain.slice(2) : plain;
  return body ? `SG-${body}` : '';
}

// Find a booking by the code the farmer shows at the counter (PRD O6).
export function CheckInPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const lookup = useMutation({
    mutationFn: (c: string) => unwrap(api.GET('/owner/bookings/lookup', { params: { query: { code: c } } })),
    onSuccess: (b, c) => {
      queryClient.setQueryData(['owner', 'booking', b.id], b);
      navigate(ownerPaths.booking(b.id), { state: { code: c } });
    },
    onError: (e) => {
      setError(
        e instanceof ApiError && e.status === 404
          ? 'No booking on your units has this code. Check it with the farmer.'
          : 'We could not search. Check your internet connection and try again.',
      );
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = normaliseCode(code);
    if (c.length < 8) return setError('Enter the full code, like SG-7K2P9.');
    lookup.mutate(c);
  };

  return (
    <OwnerPage>
      <div className="flex flex-col gap-6">
        <h1 className="text-26 font-bold">Check in with a code</h1>
        <p className="text-16 text-muted-foreground">
          The farmer got this code by SMS when they paid. It also shows in their app.
        </p>
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-17">
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor="lookup-code">Booking code</FieldLabel>
          <Input
            id="lookup-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setError('');
            }}
            placeholder="SG-7K2P9"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            aria-invalid={!!error || undefined}
            className="h-56 text-26 font-semibold tracking-[0.08em]"
          />
          <FieldDescription>You can leave out the SG- at the start.</FieldDescription>
          <FieldError errors={[error ? { message: error } : undefined]} />
        </Field>
        <Button type="submit" size="lg" disabled={lookup.isPending}>
          {lookup.isPending && <Spinner aria-hidden="true" />}
          Find booking
        </Button>
      </form>
    </OwnerPage>
  );
}
