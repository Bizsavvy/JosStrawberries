import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { setTokens } from '@/lib/auth';
import { PHONE_ERROR, toE164 } from '@/lib/phone';
import { ownerPaths, safeNext } from '@/lib/session';
import { OnboardingPage, PasswordInput } from '../owner/onboarding/OnboardingPage';

type Errors = Partial<Record<'fullName' | 'phone' | 'password' | 'form', string>>;

const copy = {
  OWNER: {
    title: 'List your cold storage',
    intro: 'Create an owner account. Farmers near you can then book your cold rooms and vehicles.',
  },
  FARMER: {
    title: 'Create your account',
    intro: 'Book cold storage near your farm, and pay safely online.',
  },
};

// Owner: Figma "Owner / 1 Create account". Farmer: the same form, without steps.
export function SignUpPage({ role }: { role: 'OWNER' | 'FARMER' }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const location = useLocation();
  const kept = (location.state ?? {}) as { fullName?: string };
  const [errors, setErrors] = useState<Errors>({});
  const next = params.get('next');

  const register = useMutation({
    mutationFn: (body: { fullName: string; phone: string; password: string }) =>
      unwrap(api.POST('/auth/register', { body: { ...body, role } })),
    onSuccess: (res) => {
      setTokens(res);
      queryClient.setQueryData(['me'], { user: res.user });
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      const verify = role === 'OWNER' ? ownerPaths.verify : '/verify';
      navigate(next ? `${verify}?next=${encodeURIComponent(safeNext(next, '/'))}` : verify);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ phone: 'An account with this phone number already exists. Log in instead.' });
      } else if (error instanceof ApiError && error.status === 422) {
        setErrors(error.fieldErrors);
      } else {
        setErrors({ form: 'We could not create your account. Check your internet connection and try again.' });
      }
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get('fullName') ?? '').trim();
    const phone = toE164(String(form.get('phone') ?? ''));
    const password = String(form.get('password') ?? '');
    const next: Errors = {};
    if (fullName.length < 2) next.fullName = 'Enter your full name.';
    if (!phone) next.phone = PHONE_ERROR;
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    if (Object.keys(next).length === 0 && phone) register.mutate({ fullName, phone, password });
  }

  const logInHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';

  return (
    <OnboardingPage
      step={role === 'OWNER' ? 1 : undefined}
      back={role === 'OWNER' ? '/' : safeNext(next, '/farmer/search')}
      title={copy[role].title}
      intro={copy[role].intro}
      onSubmit={onSubmit}
      actions={
        <>
          {errors.form && (
            <p role="alert" className="text-13 text-danger-strong">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" disabled={register.isPending}>
            {register.isPending && <Spinner />}
            {register.isPending ? 'Creating account…' : 'Create account'}
          </Button>
          <p className="text-center text-13 text-muted-foreground">
            Already have an account?{' '}
            <Link to={logInHref} className="inline-flex min-h-44 items-center font-semibold text-primary-strong underline underline-offset-4">
              Log in
            </Link>
          </p>
        </>
      }
    >
      <div className="flex flex-col gap-17">
        <Field data-invalid={!!errors.fullName || undefined}>
          <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
          <Input
            id="signup-name"
            name="fullName"
            autoComplete="name"
            defaultValue={kept.fullName}
            aria-invalid={!!errors.fullName || undefined}
          />
          <FieldError errors={[errors.fullName ? { message: errors.fullName } : undefined]} />
        </Field>
        <Field data-invalid={!!errors.phone || undefined}>
          <FieldLabel htmlFor="signup-phone">Phone number</FieldLabel>
          <Input
            id="signup-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="0801 234 5678"
            aria-invalid={!!errors.phone || undefined}
          />
          {errors.phone ? (
            <FieldError errors={[{ message: errors.phone }]} />
          ) : (
            <FieldDescription>We will text a code to this number.</FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.password || undefined}>
          <FieldLabel htmlFor="signup-password">Password</FieldLabel>
          <PasswordInput
            id="signup-password"
            name="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password || undefined}
          />
          {errors.password ? (
            <FieldError errors={[{ message: errors.password }]} />
          ) : (
            <FieldDescription>Use at least 8 characters.</FieldDescription>
          )}
        </Field>
      </div>
    </OnboardingPage>
  );
}
