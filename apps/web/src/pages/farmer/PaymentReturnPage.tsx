import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleXIcon, ClockIcon, TimerOffIcon, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { api, unwrap } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { paths } from './coldRoomSearch';
import { formatTime, startPayment } from './bookingShared';

// The provider sends the farmer back here with ?reference=. The webhook can
// arrive late, so we ask the backend to check the payment now.
export function PaymentReturnPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const reference = params.get('reference');
  if (!reference) return <Navigate to={paths.booking(id)} replace />;
  return <PaymentCheck id={id} reference={reference} />;
}

function PaymentCheck({ id, reference }: { id: string; reference: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const verify = useQuery({
    queryKey: ['payment-verify', reference],
    queryFn: () => unwrap(api.POST('/payments/verify', { body: { reference } })),
    staleTime: Infinity,
    gcTime: 0,
    retry: 2,
  });
  const payAgain = useMutation({ mutationFn: () => startPayment(id) });

  const paid = verify.data && ['HELD', 'RELEASED'].includes(verify.data.status);
  useEffect(() => {
    if (!verify.data) return;
    queryClient.setQueryData(['booking', id], verify.data.booking);
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    if (paid) navigate(`${paths.booking(id)}?paid=1`, { replace: true });
  }, [verify.data, paid, id, navigate, queryClient]);

  if (verify.isPending || paid) {
    return (
      <main aria-busy="true" className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-center justify-center gap-17 p-17 text-center">
        <Spinner className="size-27 text-primary" aria-hidden="true" />
        <div className="flex flex-col gap-4">
          <h1 className="text-20 font-semibold">Checking your payment…</h1>
          <p className="text-16 text-muted-foreground">This takes a few seconds.</p>
        </div>
      </main>
    );
  }

  if (verify.isError) {
    return (
      <Outcome icon={CircleXIcon} tone="danger" title="We could not check your payment">
        <p>Check your internet connection and try again. If you paid, your booking updates in a few minutes.</p>
        <Actions>
          <Button size="lg" onClick={() => verify.refetch()}>
            Try again
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link to={paths.booking(id)}>See booking</Link>
          </Button>
        </Actions>
      </Outcome>
    );
  }

  const { booking, status } = verify.data;
  if (booking.status === 'EXPIRED') {
    return (
      <Outcome icon={TimerOffIcon} tone="neutral" title="This booking expired">
        <p>You did not pay within 15 minutes, so we gave the space back. No money was taken.</p>
        <Actions>
          <Button asChild size="lg">
            <Link to={paths.search}>Search again</Link>
          </Button>
        </Actions>
      </Outcome>
    );
  }

  const heldUntil = booking.expiresAt ? ` Your space is held until ${formatTime(booking.expiresAt)}.` : '';
  const pay = (
    <Button size="lg" disabled={payAgain.isPending} onClick={() => payAgain.mutate()}>
      {payAgain.isPending && <Spinner aria-hidden="true" />}
      {status === 'FAILED' ? 'Try again' : `Pay ${formatMoney(booking.price.total)}`}
    </Button>
  );
  return status === 'FAILED' ? (
    <Outcome icon={CircleXIcon} tone="danger" title="Your payment did not go through">
      <p>No money was taken.{heldUntil}</p>
      <Actions error={payAgain.isError}>
        {pay}
        <Button asChild size="lg" variant="ghost">
          <Link to={paths.booking(id)}>See booking</Link>
        </Button>
      </Actions>
    </Outcome>
  ) : (
    <Outcome icon={ClockIcon} tone="warning" title="You have not paid yet">
      <p>{heldUntil ? `${heldUntil.trim()} Pay before then to keep it.` : 'Pay to confirm your booking.'}</p>
      <Actions error={payAgain.isError}>
        {pay}
        <Button asChild size="lg" variant="ghost">
          <Link to={paths.booking(id)}>See booking</Link>
        </Button>
      </Actions>
    </Outcome>
  );
}

const toneClass = {
  danger: 'bg-danger-soft text-danger-strong',
  warning: 'bg-warning-soft text-warning-strong',
  neutral: 'bg-surface-high text-muted-foreground',
};

function Outcome({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: LucideIcon;
  tone: keyof typeof toneClass;
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col gap-17 px-17 pt-72 pb-27 text-16">
      <span className={cn('flex size-72 items-center justify-center rounded-full', toneClass[tone])}>
        <Icon aria-hidden="true" className="size-33" />
      </span>
      <h1 className="text-26 font-bold">{title}</h1>
      {children}
    </main>
  );
}

function Actions({ error = false, children }: { error?: boolean; children: ReactNode }) {
  return (
    <div className="mt-auto flex flex-col gap-10 pt-27">
      {error && (
        <p role="alert" className="text-13 text-danger-strong">
          We could not open the payment page. Check your internet connection and try again.
        </p>
      )}
      {children}
    </div>
  );
}
