import { useSearchParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FlaskConicalIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { env } from '@/lib/env';
import { formatMoney } from '@/lib/format';
import type { Money } from '@/lib/types';

/**
 * Stands in for the payment provider's checkout page in mock mode only. The
 * real backend serves its own simulated page until Bachs is connected
 * (docs/api-contract.md, Payments). It asks for no card details.
 */
export function DemoCheckoutPage() {
  const [params] = useSearchParams();
  const reference = params.get('reference') ?? '';
  const endpoint = `${env.apiBaseUrl}/__demo/checkout/${encodeURIComponent(reference)}`;

  const checkout = useQuery({
    queryKey: ['demo-checkout', reference],
    queryFn: async () => {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Payment not found');
      return (await res.json()) as { amount: Money; unitName: string; code: string; callbackUrl: string };
    },
    retry: false,
  });

  const settle = useMutation({
    mutationFn: async (outcome: 'PAID' | 'FAILED' | 'PENDING') => {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome }),
      });
      if (!res.ok) throw new Error('Could not settle');
      const { callbackUrl } = (await res.json()) as { callbackUrl: string };
      window.location.assign(`${callbackUrl}?reference=${encodeURIComponent(reference)}`);
      await new Promise(() => {});
    },
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center gap-27 px-17 py-44">
      <div className="flex flex-col items-start gap-10">
        <Badge variant="warning">
          <FlaskConicalIcon aria-hidden="true" />
          Demo payment
        </Badge>
        <h1 className="text-26 font-bold">Test checkout</h1>
        <p className="text-16 text-muted-foreground">
          No real money moves on this page. A real payment page replaces it after the demo.
        </p>
      </div>

      {checkout.isPending ? (
        <Skeleton className="h-116 w-full rounded-17" />
      ) : checkout.isError ? (
        <p role="alert" className="text-16">
          This payment link does not work any more. Go back to the app and pay from your booking.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-4 rounded-17 bg-surface p-17">
            <p className="text-13 text-muted-foreground">
              Booking {checkout.data.code} · {checkout.data.unitName}
            </p>
            <p className="text-33 font-bold">{formatMoney(checkout.data.amount)}</p>
          </div>
          <div className="flex flex-col gap-10">
            {settle.isError && (
              <p role="alert" className="text-13 text-danger-strong">
                Something went wrong. Try again.
              </p>
            )}
            <Button size="lg" disabled={settle.isPending} onClick={() => settle.mutate('PAID')}>
              {settle.isPending && settle.variables === 'PAID' && <Spinner aria-hidden="true" />}
              Pay {formatMoney(checkout.data.amount)}
            </Button>
            <Button size="lg" variant="ghost" disabled={settle.isPending} onClick={() => settle.mutate('PENDING')}>
              Cancel payment
            </Button>
            <button
              type="button"
              disabled={settle.isPending}
              onClick={() => settle.mutate('FAILED')}
              className="min-h-44 text-13 text-muted-foreground underline underline-offset-4"
            >
              Test a failed payment
            </button>
          </div>
        </>
      )}
    </main>
  );
}
