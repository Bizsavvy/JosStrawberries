import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { setTokens } from '@/lib/auth';
import { PHONE_ERROR, toE164 } from '@/lib/phone';
import { homeFor, meQuery, ownerPaths, safeNext } from '@/lib/session';
import { OnboardingPage, PasswordInput } from '../owner/onboarding/OnboardingPage';

type Errors = Partial<Record<'phone' | 'password' | 'form', string>>;

// Log in for farmers, owners and admins. No Figma screen yet: built from the
// sign-up screen's parts.
export function LogInPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const next = params.get('next');
  const [errors, setErrors] = useState<Errors>({});

  const logIn = useMutation({
    mutationFn: (body: { phone: string; password: string }) => unwrap(api.POST('/auth/login', { body })),
    onSuccess: async (res) => {
      setTokens(res);
      const me = await queryClient.fetchQuery({ ...meQuery(), staleTime: 0 });
      if (!me.user.phoneVerified) {
        const verify = me.user.role === 'OWNER' ? ownerPaths.verify : '/verify';
        navigate(next ? `${verify}?next=${encodeURIComponent(next)}` : verify, { replace: true });
        return;
      }
      navigate(homeFor(me, next), { replace: true });
    },
    onError: (error) => {
      setErrors({
        form:
          error instanceof ApiError && error.status === 401
            ? 'Phone number or password is wrong.'
            : 'We could not log you in. Check your internet connection and try again.',
      });
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = toE164(String(form.get('phone') ?? ''));
    const password = String(form.get('password') ?? '');
    const next: Errors = {};
    if (!phone) next.phone = PHONE_ERROR;
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length === 0 && phone) logIn.mutate({ phone, password });
  }

  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

  return (
    <OnboardingPage
      back={safeNext(next, '/')}
      title="Log in"
      intro="Use the phone number you signed up with."
      onSubmit={onSubmit}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={logIn.isPending}>
            {logIn.isPending && <Spinner />}
            {logIn.isPending ? 'Logging in…' : 'Log in'}
          </Button>
          <div className="flex flex-col items-center text-13 text-muted-foreground">
            <p>
              New here?{' '}
              <Link to={withNext('/sign-up')} className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4">
                Create a farmer account
              </Link>
            </p>
            <p>
              Own a cold room or vehicle?{' '}
              <Link to={ownerPaths.signUp} className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4">
                List it
              </Link>
            </p>
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        <Field data-invalid={!!errors.phone || undefined}>
          <FieldLabel htmlFor="login-phone">Phone number</FieldLabel>
          <Input
            id="login-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="0801 234 5678"
            aria-invalid={!!errors.phone || undefined}
          />
          <FieldError errors={[errors.phone ? { message: errors.phone } : undefined]} />
        </Field>
        <Field data-invalid={!!errors.password || undefined}>
          <FieldLabel htmlFor="login-password">Password</FieldLabel>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password || undefined}
          />
          <FieldError errors={[errors.password ? { message: errors.password } : undefined]} />
        </Field>
      </div>
    </OnboardingPage>
  );
}
