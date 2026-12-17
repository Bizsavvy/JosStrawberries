import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { AdminErrorState, AdminPageHeader, DetailField, adminQueries } from './adminShared';

// Settings (PRD A6, P1): commission rate % + read-only platform timers.
export function AdminSettingsPage() {
  const settings = useQuery(adminQueries.settings());
  const qc = useQueryClient();
  const [rate, setRate] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (settings.data?.commissionRatePct !== undefined) {
      setRate(String(settings.data.commissionRatePct));
    }
  }, [settings.data?.commissionRatePct]);

  const save = useMutation({
    mutationFn: (commissionRatePct: number) =>
      unwrap(api.PATCH('/admin/settings', { body: { commissionRatePct } })),
    onSuccess: async () => {
      toast.success('Commission rate saved.');
      await qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not save settings.'),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const num = Number(rate);
    if (rate.trim() === '' || Number.isNaN(num) || num < 0 || num > 100) {
      setError('Enter a number between 0 and 100.');
      return;
    }
    setError(null);
    save.mutate(num);
  }

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Settings" description="Platform commission and booking timer rules." />

      {settings.isPending ? (
        <Skeleton className="h-116 max-w-[560px] rounded-17" />
      ) : settings.isError ? (
        <AdminErrorState title="Could not load settings" error={settings.error} onRetry={() => settings.refetch()} />
      ) : (
        <div className="grid max-w-[560px] gap-27">
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-17 rounded-17 bg-surface p-27">
            <Field data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="commission-rate">Commission rate (%)</FieldLabel>
              <Input
                id="commission-rate"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.5"
                value={rate}
                onChange={(e) => {
                  setRate(e.target.value);
                  setError(null);
                }}
                aria-invalid={!!error || undefined}
              />
              <FieldDescription>Applies to bookings made after you save.</FieldDescription>
              <FieldError errors={[error ? { message: error } : undefined]} />
            </Field>
            <div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Spinner />}
                Save commission rate
              </Button>
            </div>
          </form>

          <section aria-labelledby="timers-title" className="flex flex-col gap-17 rounded-17 bg-surface p-27">
            <h2 id="timers-title" className="text-20 font-semibold">
              Booking timers
            </h2>
            <dl className="flex flex-col gap-17">
              <DetailField label="Payment hold time">
                {settings.data.paymentHoldMinutes ?? 15} minutes
              </DetailField>
              <DetailField label="Owner reply time for trips">
                {settings.data.ownerAcceptMinutes ?? 30} minutes
              </DetailField>
              <DetailField label="Auto-confirm delivery">
                {settings.data.autoConfirmDeliveryHours ?? 24} hours
              </DetailField>
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}

