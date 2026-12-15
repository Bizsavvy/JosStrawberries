// Mock API for the browser, used when VITE_USE_MOCKS=true. Each handler
// answers with the shape the contract gives for that endpoint.
// Add a handler here when you build a screen for an endpoint that is not mocked yet.
//
// Log-in in the mocks: any seeded phone number (see data.ts), any password of
// 8 or more characters. The phone code is always 123456.
//
// The mocks do not enforce roles. Without a log-in, /owner routes act as
// Amina (Plateau Cold Hub) and /bookings acts as Musa (a farmer).
import { http, HttpResponse } from 'msw/http';
import { env } from '../lib/env';
import type { ApiErrorBody, Booking, OwnerProfile, Unit, User } from '../lib/types';
import {
  banks,
  bookings,
  daysBetween,
  distanceKm,
  ownerProfiles,
  priceStationary,
  priceTrip,
  produceTypes,
  seedUsers,
  units,
  users,
} from './data';

const url = (path: string) => `${env.apiBaseUrl}${path}`;

// ---------------------------------------------------------------- Helpers

const fail = (statusCode: number, error: ApiErrorBody['error'], message: string, details?: ApiErrorBody['details']) =>
  HttpResponse.json<ApiErrorBody>({ statusCode, error, message, ...(details ? { details } : {}) }, { status: statusCode });

const notFound = () => fail(404, 'NOT_FOUND', 'Not found.');

/** Applies ?page and ?limit and returns { data, meta }. */
function paged<T>(request: Request, items: T[]) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  return { data: items.slice((page - 1) * limit, page * limit), meta: { page, limit, total: items.length } };
}

// Mock tokens carry the user id, so a page reload can find the user again.
const tokensFor = (user: User) => ({
  accessToken: `mock-access.${user.id}`,
  refreshToken: `mock-refresh.${user.id}`,
});

function currentUser(request: Request): User | undefined {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const userId = token?.startsWith('mock-access.') ? token.slice('mock-access.'.length) : undefined;
  return users.find((u) => u.id === userId);
}

/** The contract: a farmer never sees commission or ownerPayout. */
function forFarmer(booking: Booking): Booking {
  const { commission: _c, ownerPayout: _o, ...price } = booking.price;
  return { ...booking, price };
}

const isLive = (unit: Unit) =>
  unit.status === 'ACTIVE' &&
  ownerProfiles.some((p) => p.userId === unit.ownerId && p.approvalStatus === 'APPROVED');

/** Owner routes act as the logged-in owner, or as Amina when nobody is logged in. */
const ownerOf = (request: Request) => currentUser(request) ?? seedUsers.amina;

// Uploaded photos stay in the browser as blob URLs, like a fake CDN.
const uploaded = new Map<string, Blob>();

const OPEN_STATUSES: Booking['status'][] = ['PENDING_PAYMENT', 'AWAITING_OWNER', 'CONFIRMED', 'IN_PROGRESS'];

// ---------------------------------------------------------------- Handlers

export const handlers = [
  // Auth --------------------------------------------------------------
  http.post(url('/auth/register'), async ({ request }) => {
    const body = (await request.json()) as { fullName: string; phone: string; role: 'FARMER' | 'OWNER' };
    if (users.some((u) => u.phone === body.phone)) {
      return fail(409, 'CONFLICT', 'An account with this phone number already exists.');
    }
    const user: User = {
      id: crypto.randomUUID(),
      role: body.role,
      fullName: body.fullName,
      phone: body.phone,
      phoneVerified: false,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    return HttpResponse.json({ user, ...tokensFor(user) }, { status: 201 });
  }),

  http.post(url('/auth/login'), async ({ request }) => {
    const { phone, password } = (await request.json()) as { phone: string; password: string };
    const user = users.find((u) => u.phone === phone);
    if (!user || !password || password.length < 8) {
      return fail(401, 'UNAUTHORIZED', 'Phone number or password is wrong.');
    }
    return HttpResponse.json({ user, ...tokensFor(user) });
  }),

  http.post(url('/auth/otp/verify'), async ({ request }) => {
    const { phone, code } = (await request.json()) as { phone: string; code: string };
    const user = users.find((u) => u.phone === phone);
    if (!user) return notFound();
    if (code !== '123456') {
      return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.', [
        { field: 'code', message: 'This code is wrong.' },
      ]);
    }
    user.phoneVerified = true;
    return HttpResponse.json({ user });
  }),

  http.post(url('/auth/otp/resend'), () => new HttpResponse(null, { status: 204 })),

  http.post(url('/auth/refresh'), async ({ request }) => {
    const { refreshToken } = (await request.json()) as { refreshToken: string };
    const userId = refreshToken?.startsWith('mock-refresh.') ? refreshToken.slice('mock-refresh.'.length) : '';
    const user = users.find((u) => u.id === userId);
    if (!user) return fail(401, 'UNAUTHORIZED', 'Your session has ended. Log in again.');
    return HttpResponse.json(tokensFor(user));
  }),

  http.post(url('/auth/logout'), () => new HttpResponse(null, { status: 204 })),

  http.get(url('/me'), ({ request }) => {
    const user = currentUser(request);
    if (!user) return fail(401, 'UNAUTHORIZED', 'Log in to continue.');
    if (user.role !== 'OWNER') return HttpResponse.json({ user });
    const ownerProfile = ownerProfiles.find((p) => p.userId === user.id);
    return HttpResponse.json({
      user,
      ...(ownerProfile ? { ownerProfile } : {}),
      onboarding: {
        phoneVerified: user.phoneVerified,
        profileDone: !!ownerProfile,
        payoutDone: !!ownerProfile?.payoutAccount,
        firstUnitDone: units.some((u) => u.ownerId === user.id),
      },
    });
  }),

  // Discovery ---------------------------------------------------------
  http.get(url('/produce-types'), () => HttpResponse.json({ data: produceTypes })),

  http.get(url('/units/search/stationary'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const here = { lat: Number(q.get('lat')), lng: Number(q.get('lng')) };
    const quantityKg = Number(q.get('quantityKg'));
    const startDate = q.get('startDate');
    const endDate = q.get('endDate');
    const radiusKm = Number(q.get('radiusKm') ?? 50);
    const produceTypeId = q.get('produceTypeId');
    if (!startDate || !endDate || !(quantityKg > 0) || Number.isNaN(here.lat) || Number.isNaN(here.lng)) {
      return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.');
    }
    const days = daysBetween(startDate, endDate);
    const results = units
      .filter((u) => u.type === 'STATIONARY' && isLive(u))
      .filter((u) => !produceTypeId || u.produceTypeIds.includes(produceTypeId))
      .map((unit) => {
        const booked = bookings
          .filter((b) => b.unit.id === unit.id && OPEN_STATUSES.includes(b.status))
          .reduce((sum, b) => sum + b.quantityKg, 0);
        return {
          unit,
          distanceKm: distanceKm(here, unit.stationary!.location),
          freeCapacityKg: unit.capacityKg - booked,
          total: priceStationary(unit, quantityKg, days).total,
        };
      })
      .filter((r) => r.distanceKm <= radiusKm && r.freeCapacityKg >= quantityKg)
      .sort((a, b) => a.distanceKm - b.distanceKm);
    return HttpResponse.json(paged(request, results));
  }),

  http.get(url('/units/search/mobile'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const pickup = { lat: Number(q.get('pickupLat')), lng: Number(q.get('pickupLng')) };
    const dropoff = { lat: Number(q.get('dropoffLat')), lng: Number(q.get('dropoffLng')) };
    const quantityKg = Number(q.get('quantityKg'));
    const tripKm = distanceKm(pickup, dropoff);
    const results = units
      .filter((u) => u.type === 'MOBILE' && isLive(u) && u.capacityKg >= quantityKg)
      .map((unit) => ({
        unit,
        distanceKm: distanceKm(unit.mobile!.baseLocation, pickup),
        tripDistanceKm: tripKm,
        total: priceTrip(unit, tripKm).total,
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
    return HttpResponse.json(paged(request, results));
  }),

  http.get(url('/units/:id'), ({ params }) => {
    const unit = units.find((u) => u.id === params.id);
    return unit ? HttpResponse.json(unit) : notFound();
  }),

  // Farmer bookings -----------------------------------------------------
  http.post(url('/bookings/quote'), async ({ request }) => {
    const body = (await request.json()) as {
      unitId: string;
      quantityKg: number;
      startDate?: string;
      endDate?: string;
      pickup?: { lat: number; lng: number };
      dropoff?: { lat: number; lng: number };
    };
    const unit = units.find((u) => u.id === body.unitId);
    if (!unit) return notFound();
    if (body.quantityKg > unit.capacityKg) {
      return HttpResponse.json({ available: false, reason: 'This unit cannot hold that much.' });
    }
    const full =
      unit.type === 'STATIONARY' && body.startDate && body.endDate
        ? priceStationary(unit, body.quantityKg, daysBetween(body.startDate, body.endDate))
        : priceTrip(unit, distanceKm(body.pickup!, body.dropoff!));
    return HttpResponse.json({ available: true, price: { lines: full.lines, total: full.total } });
  }),

  http.get(url('/bookings'), ({ request }) => {
    const farmer = currentUser(request) ?? seedUsers.musa;
    const status = new URL(request.url).searchParams.get('status');
    const mine = bookings.filter((b) => b.farmer.id === farmer.id && (!status || b.status === status));
    return HttpResponse.json(paged(request, mine.map(forFarmer)));
  }),

  http.get(url('/bookings/:id'), ({ params }) => {
    const booking = bookings.find((b) => b.id === params.id);
    return booking ? HttpResponse.json(forFarmer(booking)) : notFound();
  }),

  // Owner ---------------------------------------------------------------
  http.get(url('/owner/units'), ({ request }) => {
    const owner = currentUser(request) ?? seedUsers.amina;
    const q = new URL(request.url).searchParams;
    const mine = units.filter(
      (u) =>
        u.ownerId === owner.id &&
        (!q.get('type') || u.type === q.get('type')) &&
        (!q.get('status') || u.status === q.get('status')),
    );
    return HttpResponse.json(paged(request, mine));
  }),

  // Onboarding ----------------------------------------------------------
  http.put(url('/owner/profile'), async ({ request }) => {
    const owner = ownerOf(request);
    const body = (await request.json()) as Pick<OwnerProfile, 'businessName' | 'unitTypes' | 'location'>;
    if (!body.businessName || body.businessName.trim().length < 2) {
      return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.', [
        { field: 'businessName', message: 'Enter your business name.' },
      ]);
    }
    let profile = ownerProfiles.find((p) => p.userId === owner.id);
    if (profile) {
      Object.assign(profile, body);
    } else {
      profile = { userId: owner.id, approvalStatus: 'PENDING_REVIEW', ...body };
      ownerProfiles.push(profile);
    }
    return HttpResponse.json(profile);
  }),

  http.get(url('/banks'), () => HttpResponse.json({ data: banks })),

  // Any 10-digit number resolves, except 0000000000, which tests the "not found" state.
  http.post(url('/owner/payout-account/resolve'), async ({ request }) => {
    const { bankCode, accountNumber } = (await request.json()) as { bankCode: string; accountNumber: string };
    if (!banks.some((b) => b.code === bankCode) || !/^\d{10}$/.test(accountNumber) || accountNumber === '0000000000') {
      return fail(404, 'NOT_FOUND', 'We could not find this account.');
    }
    const owner = ownerOf(request);
    const name = ownerProfiles.find((p) => p.userId === owner.id)?.businessName ?? owner.fullName;
    return HttpResponse.json({ accountName: name.toUpperCase() });
  }),

  http.put(url('/owner/payout-account'), async ({ request }) => {
    const { bankCode, accountNumber } = (await request.json()) as { bankCode: string; accountNumber: string };
    const owner = ownerOf(request);
    const profile = ownerProfiles.find((p) => p.userId === owner.id);
    const bank = banks.find((b) => b.code === bankCode);
    if (!profile || !bank || accountNumber === '0000000000') return notFound();
    profile.payoutAccount = {
      bankCode,
      bankName: bank.name,
      accountNumberLast4: accountNumber.slice(-4),
      accountName: profile.businessName.toUpperCase(),
    };
    return HttpResponse.json(profile.payoutAccount);
  }),

  http.post(url('/uploads'), async ({ request }) => {
    const file = (await request.formData()).get('file');
    if (!(file instanceof Blob) || !file.type.startsWith('image/')) {
      return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.', [
        { field: 'file', message: 'Choose a photo (JPG or PNG).' },
      ]);
    }
    const blobUrl = URL.createObjectURL(file);
    uploaded.set(blobUrl, file);
    return HttpResponse.json({ url: blobUrl }, { status: 201 });
  }),

  http.post(url('/owner/units'), async ({ request }) => {
    const owner = ownerOf(request);
    const body = (await request.json()) as Omit<Unit, 'id' | 'ownerId' | 'ownerName' | 'status' | 'createdAt'> & {
      draft?: boolean;
    };
    const { draft, ...input } = body;
    const unit: Unit = {
      ...input,
      photos: input.photos ?? [],
      id: crypto.randomUUID(),
      ownerId: owner.id,
      ownerName: ownerProfiles.find((p) => p.userId === owner.id)?.businessName ?? owner.fullName,
      status: draft ? 'DRAFT' : 'PENDING_REVIEW',
      createdAt: new Date().toISOString(),
    };
    units.push(unit);
    return HttpResponse.json(unit, { status: 201 });
  }),

  // Declared before /owner/bookings/:id, the same as in NestJS.
  http.get(url('/owner/bookings/lookup'), ({ request }) => {
    const code = new URL(request.url).searchParams.get('code');
    const booking = bookings.find((b) => b.code === code);
    return booking ? HttpResponse.json(booking) : notFound();
  }),

  http.get(url('/owner/bookings'), ({ request }) => {
    const owner = currentUser(request) ?? seedUsers.amina;
    const q = new URL(request.url).searchParams;
    const ownUnitIds = new Set(units.filter((u) => u.ownerId === owner.id).map((u) => u.id));
    const list = bookings.filter(
      (b) =>
        ownUnitIds.has(b.unit.id) &&
        (!q.get('unitId') || b.unit.id === q.get('unitId')) &&
        (!q.get('type') || b.type === q.get('type')) &&
        (!q.get('status') || b.status === q.get('status')),
    );
    return HttpResponse.json(paged(request, list));
  }),

  http.get(url('/owner/bookings/:id'), ({ params }) => {
    const booking = bookings.find((b) => b.id === params.id);
    return booking ? HttpResponse.json(booking) : notFound();
  }),

  // Admin ---------------------------------------------------------------
  http.get(url('/admin/overview'), () => {
    const sum = (list: Booking[], pick: (b: Booking) => number) => list.reduce((s, b) => s + pick(b), 0);
    const held = bookings.filter((b) => b.payment.status === 'HELD');
    const completed = bookings.filter((b) => b.status === 'COMPLETED');
    return HttpResponse.json({
      units: {
        stationary: units.filter((u) => u.type === 'STATIONARY').length,
        mobile: units.filter((u) => u.type === 'MOBILE').length,
        pendingReview: units.filter((u) => u.status === 'PENDING_REVIEW').length,
      },
      owners: {
        approved: ownerProfiles.filter((p) => p.approvalStatus === 'APPROVED').length,
        pendingReview: ownerProfiles.filter((p) => p.approvalStatus === 'PENDING_REVIEW').length,
      },
      farmers: users.filter((u) => u.role === 'FARMER').length,
      bookings: {
        active: bookings.filter((b) => OPEN_STATUSES.includes(b.status)).length,
        completedThisMonth: completed.length,
      },
      money: {
        held: { amount: sum(held, (b) => b.price.total.amount), currency: 'NGN' },
        commissionThisMonth: { amount: sum(completed, (b) => b.price.commission?.amount ?? 0), currency: 'NGN' },
        grossThisMonth: { amount: sum(completed, (b) => b.price.total.amount), currency: 'NGN' },
      },
      // 3 simulated devices, one offline, and one open warning (contract seed data).
      devices: { online: 2, offline: 1 },
      openAlerts: { warning: 1, critical: 0 },
    });
  }),

  http.get(url('/admin/units'), ({ request }) => HttpResponse.json(paged(request, units))),

  http.get(url('/admin/bookings'), ({ request }) => {
    const status = new URL(request.url).searchParams.get('status');
    return HttpResponse.json(paged(request, bookings.filter((b) => !status || b.status === status)));
  }),
];
