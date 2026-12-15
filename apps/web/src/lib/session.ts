import { queryOptions } from '@tanstack/react-query';
import { api, ApiError, unwrap } from './api';
import type { MeResponse } from './types';

/** The logged-in user. A 401 means nobody is logged in. */
export function meQuery() {
  return queryOptions({
    queryKey: ['me'],
    queryFn: () => unwrap(api.GET('/me')),
    retry: false,
    staleTime: 30_000,
  });
}

export const isLoggedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

/** Only allow paths inside this app, so a link cannot send people to another site. */
export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

export const ownerPaths = {
  signUp: '/owner/sign-up',
  verify: '/owner/verify',
  unitTypes: '/owner/onboarding/what-you-have',
  business: '/owner/onboarding/business',
  payout: '/owner/onboarding/payout',
  firstUnit: '/owner/onboarding/first-unit',
  newUnit: '/owner/units/new',
  inReview: (unitId: string) => `/owner/units/${unitId}/in-review`,
  home: '/owner',
  bookings: '/owner/bookings',
  booking: (id: string) => `/owner/bookings/${id}`,
  checkIn: '/owner/check-in',
  units: '/owner/units',
  earnings: '/owner/earnings',
  account: '/owner/account',
};

/** Where an owner should go next, from their onboarding progress. */
export function ownerNextPath(me: MeResponse) {
  const o = me.onboarding;
  if (!me.user.phoneVerified) return ownerPaths.verify;
  if (!o?.profileDone) return ownerPaths.unitTypes;
  if (!o.payoutDone) return ownerPaths.payout;
  if (!o.firstUnitDone) return ownerPaths.firstUnit;
  return ownerPaths.home;
}

/** Where to go right after log-in or after confirming the phone. */
export function homeFor(me: MeResponse, next?: string | null) {
  if (me.user.role === 'OWNER') {
    // Finish onboarding first. After that, go back to the owner page they asked for.
    const step = ownerNextPath(me);
    return step === ownerPaths.home ? safeNext(next?.startsWith('/owner') ? next : null, step) : step;
  }
  if (me.user.role === 'ADMIN') return '/admin';
  return safeNext(next, '/farmer/search');
}
