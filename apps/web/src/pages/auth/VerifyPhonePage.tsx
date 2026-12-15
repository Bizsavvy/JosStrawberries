import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClockIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { clearTokens } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatPhone } from '@/lib/phone';
import { homeFor, isLoggedOut, meQuery, ownerPaths } from '@/lib/session';
import { OnboardingPage } from '../owner/onboarding/OnboardingPage';

const RESEND_SECONDS = 60;

// Figma "Owner / 2 Enter code". Farmers use the same screen without steps.
export function VerifyPhonePage() {
  const me = useQuery(meQuery());
  const [params] = useSearchParams();
  if (me.isPending) return <Skeleton aria-label="Loading" className="m-17 h-116 rounded-17" />;
  if (me.isError) {
    return <Navigate to={isLoggedOut(me.error) ? '/login' : '/'} replace />;
  }
  const { user } = me.data;
  if (user.phoneVerified) return <Navigate to={homeFor(me.data, params.get('next'))} replace />;
  return <VerifyForm phone={user.phone} fullName={user.fullName} isOwner={user.role === 'OWNER'} next={params.get('next')} />;
}

function VerifyForm({ phone, fullName, isOwner, next }: { phone: string; fullName: string; isOwner: boolean; next: string | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = useMutation({
    mutationFn: (value: string) => unwrap(api.POST('/auth/otp/verify', { body: { phone, code: value } })),
    onSuccess: async () => {
      const me = await queryClient.fetchQuery({ ...meQuery(), staleTime: 0 });
      navigate(homeFor(me, next), { replace: true });
    },
    onError: (e) => {
      setCode('');
      setError(
        e instanceof ApiError && e.status === 422
          ? 'This code is wrong. Check the SMS and try again.'
          : 'We could not check the code. Check your internet connection and try again.',
      );
    },
  });

  const resend = useMutation({
    mutationFn: () => unwrap(api.POST('/auth/otp/resend', { body: { phone } })),
    onSuccess: () => {
      setWait(RESEND_SECONDS);
      setError(undefined);
    },
    onError: () => setError('We could not send a new code. Try again in a minute.'),
  });

  function submit(value = code) {
    if (value.length !== 6) {
      setError('Enter the 6-digit code from the SMS.');
      return;
    }
    setError(undefined);
    verify.mutate(value);
  }

  // The account exists already. To use another number, start again.
  function changeNumber() {
    clearTokens();
    queryClient.clear();
    navigate(isOwner ? ownerPaths.signUp : '/sign-up', { state: { fullName } });
  }

  const minutes = Math.floor(wait / 60);
  const seconds = String(wait % 60).padStart(2, '0');

  return (
    <OnboardingPage
      step={isOwner ? 1 : undefined}
      back={isOwner ? ownerPaths.signUp : '/sign-up'}
      title="Enter the code we sent"
      intro={
        <div className="flex flex-col items-start">
          <p>We sent a 6-digit code by SMS to {formatPhone(phone)}.</p>
          <button
            type="button"
            onClick={changeNumber}
            className="min-h-44 text-13 font-semibold text-primary-strong underline underline-offset-4"
          >
            Change number
          </button>
        </div>
      }
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      actions={
        <Button type="submit" size="lg" disabled={verify.isPending}>
          {verify.isPending && <Spinner />}
          {verify.isPending ? 'Checking…' : 'Confirm phone number'}
        </Button>
      }
    >
      <div className="flex flex-col gap-10">
        <InputOTP
          maxLength={6}
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(undefined);
          }}
          onComplete={(v: string) => submit(v)}
          aria-label="6-digit code"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? 'otp-error' : undefined}
          autoFocus
          pattern="^[0-9]*$"
        >
          <InputOTPGroup className="w-full justify-between">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} aria-invalid={!!error || undefined} className="h-56 w-48" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && (
          <p id="otp-error" role="alert" className="text-13 text-danger-strong">
            {error}
          </p>
        )}
        {env.useMocks && <p className="text-13 text-muted-foreground">Demo: the code is 123456.</p>}
      </div>
      <p className="flex items-center gap-6 text-13 text-muted-foreground" aria-live="polite">
        <ClockIcon aria-hidden="true" className="size-16" />
        {wait > 0 ? (
          `Send another code in ${minutes}:${seconds}`
        ) : (
          <button
            type="button"
            onClick={() => resend.mutate()}
            disabled={resend.isPending}
            className="min-h-44 font-semibold text-primary-strong underline underline-offset-4"
          >
            {resend.isPending ? 'Sending…' : 'Send another code'}
          </button>
        )}
      </p>
    </OnboardingPage>
  );
}
