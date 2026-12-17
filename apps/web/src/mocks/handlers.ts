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
import type { AdminOwner, ApiErrorBody, Booking, Device, OwnerProfile, Payout, Settings, Unit, User } from '../lib/types';
import {
  adminSettings,
  alerts,
  banks,
  bookings,
  daysBetween,
  devices,
  distanceKm,
  ownerProfiles,
  payments,
  payoutFailures,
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

const ownUnitIds = (request: Request) => {
  const owner = ownerOf(request);
  return new Set(units.filter((u) => u.ownerId === owner.id).map((u) => u.id));
};

/** A booking on one of the owner's units, or undefined. */
const ownBooking = (request: Request, id: unknown) =>
  bookings.find((b) => b.id === id && ownUnitIds(request).has(b.unit.id));

const ngn = (amount: number) => ({ amount, currency: 'NGN' as const });

/** Changes a booking in place and stamps updatedAt. */
function update(booking: Booking, changes: Partial<Booking>) {
  return Object.assign(booking, changes, { updatedAt: new Date().toISOString() });
}

// Uploaded photos stay in the browser as blob URLs, like a fake CDN.
const uploaded = new Map<string, Blob>();

const OPEN_STATUSES: Booking['status'][] = ['PENDING_PAYMENT', 'AWAITING_OWNER', 'CONFIRMED', 'IN_PROGRESS'];

/** A vehicle can do one trip in a 6-hour window. */
const TRIP_WINDOW_MS = 6 * 60 * 60_000;
const hasTripNear = (unitId: string, pickupAt: string, exceptId?: string) =>
  bookings.some(
    (b) =>
      b.id !== exceptId &&
      b.unit.id === unitId &&
      !!b.mobile &&
      OPEN_STATUSES.includes(expireIfLate(b).status) &&
      Math.abs(Date.parse(b.mobile.pickupAt) - Date.parse(pickupAt)) < TRIP_WINDOW_MS,
  );

/** Vehicles only take trips that start within this distance of their base. */
const VEHICLE_REACH_KM = 200;

const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

/** Booking codes skip letters and digits that look alike (0/O, 1/I/L). */
function newCode(prefix: string, length: number) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return `${prefix}-${Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')}`;
}

/** The backend expires unpaid bookings after 15 minutes. The mock does it when a booking is read. */
function expireIfLate(booking: Booking) {
  if (booking.status === 'PENDING_PAYMENT' && booking.expiresAt && Date.parse(booking.expiresAt) < Date.now()) {
    Object.assign(booking, { status: 'EXPIRED', expiresAt: undefined, updatedAt: new Date().toISOString() });
  }
  return booking;
}


/** What the payment webhook does: the money is held and the booking moves on. */
function markPaid(booking: Booking) {
  const paidAt = new Date().toISOString();
  Object.assign(booking, {
    status: booking.type === 'MOBILE' ? 'AWAITING_OWNER' : 'CONFIRMED',
    expiresAt: booking.type === 'MOBILE' ? minutesFromNow(30) : undefined,
    payment: { ...booking.payment, status: 'HELD', paidAt },
    updatedAt: paidAt,
  });
}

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

  http.patch(url('/me'), async ({ request }) => {
    const user = currentUser(request);
    if (!user) return fail(401, 'UNAUTHORIZED', 'Log in to continue.');
    const body = (await request.json()) as { fullName?: string; email?: string };
    const errors: { field: string; message: string }[] = [];
    if (body.fullName !== undefined && body.fullName.trim().length < 2) {
      errors.push({ field: 'fullName', message: 'Enter your full name.' });
    }
    if (body.email !== undefined && body.email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      errors.push({ field: 'email', message: 'Enter an email address like name@example.com.' });
    }
    if (errors.length) return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.', errors);
    if (body.fullName !== undefined) user.fullName = body.fullName.trim();
    if (body.email !== undefined) {
      if (body.email) user.email = body.email.trim();
      else delete user.email;
    }
    return HttpResponse.json(user);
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
    const pickupAt = q.get('pickupAt');
    const produceTypeId = q.get('produceTypeId');
    if (!pickupAt || !(quantityKg > 0) || [pickup.lat, pickup.lng, dropoff.lat, dropoff.lng].some(Number.isNaN)) {
      return fail(422, 'VALIDATION_FAILED', 'Some fields are not valid.');
    }
    const tripKm = distanceKm(pickup, dropoff);
    const results = units
      .filter((u) => u.type === 'MOBILE' && isLive(u) && u.capacityKg >= quantityKg)
      .filter((u) => !produceTypeId || u.produceTypeIds.includes(produceTypeId))
      .filter((u) => !hasTripNear(u.id, pickupAt))
      .map((unit) => ({
        unit,
        distanceKm: distanceKm(unit.mobile!.baseLocation, pickup),
        tripDistanceKm: tripKm,
        total: priceTrip(unit, tripKm).total,
      }))
      .filter((r) => r.distanceKm <= VEHICLE_REACH_KM)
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
      pickupAt?: string;
      pickup?: { lat: number; lng: number };
      dropoff?: { lat: number; lng: number };
    };
    const unit = units.find((u) => u.id === body.unitId);
    if (!unit) return notFound();
    if (body.quantityKg > unit.capacityKg) {
      return HttpResponse.json({ available: false, reason: 'This unit cannot hold that much.' });
    }
    if (unit.type === 'MOBILE' && body.pickupAt && hasTripNear(unit.id, body.pickupAt)) {
      return HttpResponse.json({ available: false, reason: 'This vehicle already has a trip near that time.' });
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
    const mine = bookings.map(expireIfLate).filter((b) => b.farmer.id === farmer.id && (!status || b.status === status));
    return HttpResponse.json(paged(request, mine.map(forFarmer)));
  }),

  http.get(url('/bookings/:id'), ({ params }) => {
    const booking = bookings.find((b) => b.id === params.id);
    return booking ? HttpResponse.json(forFarmer(expireIfLate(booking))) : notFound();
  }),

  http.post(url('/bookings'), async ({ request }) => {
    const body = (await request.json()) as {
      unitId: string;
      produceTypeId: string;
      quantityKg: number;
      startDate?: string;
      endDate?: string;
      pickupAt?: string;
      pickup?: NonNullable<Booking['mobile']>['pickup'];
      dropoff?: NonNullable<Booking['mobile']>['dropoff'];
    };
    const unit = units.find((u) => u.id === body.unitId);
    if (!unit || !isLive(unit)) return notFound();
    if (!(body.quantityKg > 0)) {
      return fail(422, 'VALIDATION_FAILED', 'Check the booking details.', [{ field: 'quantityKg', message: 'Enter an amount above 0 kg.' }]);
    }
    if (body.quantityKg > unit.capacityKg) {
      return fail(409, 'CONFLICT', 'This unit does not have enough free space for your booking.');
    }
    const farmer = currentUser(request) ?? seedUsers.musa;
    const now = new Date().toISOString();
    let details: Pick<Booking, 'stationary' | 'mobile' | 'price'>;
    if (unit.type === 'STATIONARY') {
      if (!body.startDate || !body.endDate || daysBetween(body.startDate, body.endDate) < 1) {
        return fail(422, 'VALIDATION_FAILED', 'Check the booking details.', [{ field: 'endDate', message: 'Choose dates at least 1 day apart.' }]);
      }
      const days = daysBetween(body.startDate, body.endDate);
      details = {
        stationary: { startDate: body.startDate, endDate: body.endDate, days },
        price: priceStationary(unit, body.quantityKg, days),
      };
    } else {
      if (!body.pickup || !body.dropoff || !body.pickupAt) {
        return fail(422, 'VALIDATION_FAILED', 'Check the booking details.', [{ field: 'pickup', message: 'Enter the pickup and drop-off places.' }]);
      }
      if (hasTripNear(unit.id, body.pickupAt)) {
        return fail(409, 'CONFLICT', 'This vehicle already has a trip near that time.');
      }
      const km = distanceKm(body.pickup, body.dropoff);
      details = {
        mobile: { pickup: body.pickup, dropoff: body.dropoff, pickupAt: body.pickupAt, distanceKm: km },
        price: priceTrip(unit, km),
      };
    }
    const booking: Booking = {
      id: crypto.randomUUID(),
      code: newCode('SG', 5),
      type: unit.type,
      status: 'PENDING_PAYMENT',
      unit: { id: unit.id, name: unit.name, type: unit.type, ownerName: unit.ownerName },
      farmer: { id: farmer.id, fullName: farmer.fullName, phone: farmer.phone },
      createdBy: 'FARMER',
      produceTypeId: body.produceTypeId,
      quantityKg: body.quantityKg,
      ...details,
      payment: { status: 'UNPAID', method: 'ONLINE' },
      expiresAt: minutesFromNow(15),
      createdAt: now,
      updatedAt: now,
    };
    bookings.unshift(booking);
    return HttpResponse.json(forFarmer(booking), { status: 201 });
  }),

  http.post(url('/bookings/:id/cancel'), async ({ params, request }) => {
    const booking = bookings.find((b) => b.id === params.id);
    if (!booking) return notFound();
    if (!['PENDING_PAYMENT', 'AWAITING_OWNER', 'CONFIRMED'].includes(expireIfLate(booking).status)) {
      return fail(409, 'CONFLICT', 'This booking can no longer be cancelled.');
    }
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    const paid = booking.payment.status === 'HELD';
    Object.assign(booking, {
      status: 'CANCELLED',
      expiresAt: undefined,
      cancelReason: body.reason,
      payment: { ...booking.payment, status: paid ? 'REFUNDED' : booking.payment.status },
      updatedAt: new Date().toISOString(),
    });
    return HttpResponse.json(forFarmer(booking));
  }),

  http.post(url('/bookings/:id/confirm-delivery'), ({ params }) => {
    const booking = bookings.find((b) => b.id === params.id);
    if (!booking) return notFound();
    if (booking.type !== 'MOBILE' || booking.status !== 'IN_PROGRESS') {
      return fail(409, 'CONFLICT', 'This trip is not on the way.');
    }
    Object.assign(booking, {
      status: 'COMPLETED',
      payment: { ...booking.payment, status: 'RELEASED' },
      updatedAt: new Date().toISOString(),
    });
    return HttpResponse.json(forFarmer(booking));
  }),

  // Payments (simulated until Bachs) ----------------------------------------
  http.post(url('/bookings/:id/pay'), async ({ params, request }) => {
    const booking = bookings.find((b) => b.id === params.id);
    if (!booking) return notFound();
    if (expireIfLate(booking).status !== 'PENDING_PAYMENT') {
      return fail(409, 'CONFLICT', 'This booking is not waiting for payment.');
    }
    const { callbackUrl } = (await request.json()) as { callbackUrl: string };
    const reference = newCode('SGP', 6);
    payments.set(reference, { bookingId: booking.id, callbackUrl, outcome: 'PENDING' });
    return HttpResponse.json({ reference, checkoutUrl: `${window.location.origin}/demo-checkout?reference=${reference}` });
  }),

  http.post(url('/payments/verify'), async ({ request }) => {
    const { reference } = (await request.json()) as { reference: string };
    const payment = payments.get(reference);
    const booking = payment && bookings.find((b) => b.id === payment.bookingId);
    if (!payment || !booking) return notFound();
    if (payment.outcome === 'PAID' && booking.payment.status === 'UNPAID') markPaid(booking);
    const status = payment.outcome === 'PAID' ? booking.payment.status : payment.outcome === 'FAILED' ? 'FAILED' : 'UNPAID';
    return HttpResponse.json({ status, booking: forFarmer(expireIfLate(booking)) });
  }),

  // Mock only: the demo checkout page reads and settles a payment here.
  http.get(url('/__demo/checkout/:reference'), ({ params }) => {
    const payment = payments.get(String(params.reference));
    const booking = payment && bookings.find((b) => b.id === payment.bookingId);
    if (!payment || !booking) return notFound();
    return HttpResponse.json({ amount: booking.price.total, unitName: booking.unit.name, code: booking.code, callbackUrl: payment.callbackUrl });
  }),

  http.post(url('/__demo/checkout/:reference'), async ({ params, request }) => {
    const payment = payments.get(String(params.reference));
    if (!payment) return notFound();
    const { outcome } = (await request.json()) as { outcome: 'PAID' | 'FAILED' | 'PENDING' };
    payment.outcome = outcome;
    return HttpResponse.json({ callbackUrl: payment.callbackUrl });
  }),

  // Readings: the latest sensor reading for a unit the farmer has booked.
  http.get(url('/units/:id/readings/latest'), ({ params }) => {
    const unit = units.find((u) => u.id === params.id);
    if (!unit) return notFound();
    const device = devices.find((d) => d.id === unit.deviceId || d.unitId === unit.id);
    if (!device) return HttpResponse.json({ unitId: unit.id, hasDevice: false });
    const recordedAt = device.latestReading?.recordedAt ?? device.lastSeenAt ?? new Date(Date.now() - 2 * 60_000).toISOString();
    const temperatureC = unit.type === 'MOBILE' ? 3.1 : 11.2;
    return HttpResponse.json({
      unitId: unit.id,
      hasDevice: true,
      online: device.online,
      lastSeenAt: device.lastSeenAt ?? recordedAt,
      reading: device.latestReading ?? {
        deviceId: device.id,
        unitId: unit.id,
        recordedAt,
        temperatureC,
        humidityPct: 88,
        airQuality: 42,
        coPpm: 3,
      },
    });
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
    const code = new URL(request.url).searchParams.get('code')?.trim().toUpperCase();
    const own = ownUnitIds(request);
    const booking = bookings.find((b) => b.code === code && own.has(b.unit.id));
    return booking ? HttpResponse.json(expireIfLate(booking)) : notFound();
  }),

  http.get(url('/owner/bookings'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const own = ownUnitIds(request);
    const list = bookings.map(expireIfLate).filter(
      (b) =>
        own.has(b.unit.id) &&
        (!q.get('unitId') || b.unit.id === q.get('unitId')) &&
        (!q.get('type') || b.type === q.get('type')) &&
        (!q.get('status') || b.status === q.get('status')),
    );
    return HttpResponse.json(paged(request, list));
  }),

  http.get(url('/owner/bookings/:id'), ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    return booking ? HttpResponse.json(expireIfLate(booking)) : notFound();
  }),

  http.post(url('/owner/bookings/:id/accept'), ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    if (!booking) return notFound();
    if (booking.status !== 'AWAITING_OWNER') return fail(409, 'CONFLICT', 'This trip is not waiting for you.');
    return HttpResponse.json(update(booking, { status: 'CONFIRMED', expiresAt: undefined }));
  }),

  http.post(url('/owner/bookings/:id/reject'), async ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    if (!booking) return notFound();
    if (booking.status !== 'AWAITING_OWNER') return fail(409, 'CONFLICT', 'This trip is not waiting for you.');
    const { reason } = (await request.json()) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Check the details.', [{ field: 'reason', message: 'Tell the farmer why.' }]);
    }
    return HttpResponse.json(
      update(booking, {
        status: 'REJECTED',
        expiresAt: undefined,
        cancelReason: reason.trim(),
        payment: { ...booking.payment, status: 'REFUNDED' },
      }),
    );
  }),

  http.post(url('/owner/bookings/:id/check-in'), async ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    if (!booking) return notFound();
    if (booking.type !== 'STATIONARY' || booking.status !== 'CONFIRMED') {
      return fail(409, 'CONFLICT', 'This booking cannot be checked in.');
    }
    const { code } = (await request.json()) as { code: string };
    if (code?.trim().toUpperCase() !== booking.code) {
      return fail(422, 'VALIDATION_FAILED', 'Check the code.', [{ field: 'code', message: 'This code does not match the booking.' }]);
    }
    return HttpResponse.json(
      update(booking, { status: 'IN_PROGRESS', stationary: { ...booking.stationary!, checkedInAt: new Date().toISOString() } }),
    );
  }),

  http.post(url('/owner/bookings/:id/check-out'), ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    if (!booking) return notFound();
    if (booking.type !== 'STATIONARY' || booking.status !== 'IN_PROGRESS') {
      return fail(409, 'CONFLICT', 'This booking is not checked in.');
    }
    return HttpResponse.json(
      update(booking, {
        status: 'COMPLETED',
        stationary: { ...booking.stationary!, checkedOutAt: new Date().toISOString() },
        payment: { ...booking.payment, status: 'RELEASED' },
      }),
    );
  }),

  http.post(url('/owner/bookings/:id/trip-stage'), async ({ params, request }) => {
    const booking = ownBooking(request, params.id);
    if (!booking) return notFound();
    const { stage } = (await request.json()) as { stage: NonNullable<NonNullable<Booking['mobile']>['stage']> };
    const order = ['EN_ROUTE_TO_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
    const current = booking.mobile?.stage ? order.indexOf(booking.mobile.stage) : -1;
    const open = booking.status === 'CONFIRMED' || booking.status === 'IN_PROGRESS';
    if (booking.type !== 'MOBILE' || !open || order.indexOf(stage) <= current) {
      return fail(409, 'CONFLICT', 'This trip cannot move to that stage.');
    }
    const now = new Date().toISOString();
    return HttpResponse.json(
      update(booking, {
        status: stage === 'EN_ROUTE_TO_PICKUP' ? booking.status : 'IN_PROGRESS',
        mobile: { ...booking.mobile!, stage, stageUpdatedAt: now, ...(stage === 'DELIVERED' ? { deliveredAt: now } : {}) },
      }),
    );
  }),

  // Earnings: worked out from the owner's bookings, as the backend would.
  http.get(url('/owner/earnings'), ({ request }) => {
    const own = ownUnitIds(request);
    const mine = bookings.filter((b) => own.has(b.unit.id));
    const sum = (list: Booking[], pick: (b: Booking) => number) => ngn(list.reduce((t, b) => t + pick(b), 0));
    const held = mine.filter((b) => b.payment.status === 'HELD');
    const released = mine.filter((b) => b.payment.status === 'RELEASED');
    const month = new Date().toISOString().slice(0, 7);
    const thisMonth = released.filter((b) => b.updatedAt.startsWith(month));
    return HttpResponse.json({
      held: sum(held, (b) => b.price.ownerPayout!.amount),
      paidOut: sum(released, (b) => b.price.ownerPayout!.amount),
      commission: sum(released, (b) => b.price.commission!.amount),
      thisMonth: { bookings: thisMonth.length, paidOut: sum(thisMonth, (b) => b.price.ownerPayout!.amount) },
    });
  }),

  // One payout per completed booking. It shows as PENDING for its first hour.
  http.get(url('/owner/payouts'), ({ request }) => {
    const own = ownUnitIds(request);
    const payouts = bookings
      .filter((b) => own.has(b.unit.id) && b.payment.status === 'RELEASED')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((b) => {
        const paid = Date.now() - Date.parse(b.updatedAt) > 60 * 60_000;
        return {
          id: `${b.id.slice(0, -4)}9${b.id.slice(-3)}`,
          bookingId: b.id,
          bookingCode: b.code,
          amount: b.price.ownerPayout!,
          commission: b.price.commission!,
          status: paid ? ('PAID' as const) : ('PENDING' as const),
          ...(paid ? { paidAt: new Date(Date.parse(b.updatedAt) + 60 * 60_000).toISOString() } : {}),
        };
      });
    return HttpResponse.json(paged(request, payouts));
  }),

  // Admin ---------------------------------------------------------------
  http.get(url('/admin/overview'), () => {
    const sum = (list: Booking[], pick: (b: Booking) => number) => list.reduce((s, b) => s + pick(b), 0);
    const held = bookings.filter((b) => b.payment.status === 'HELD');
    const completed = bookings.filter((b) => b.status === 'COMPLETED');
    const open = alerts.filter((a) => !a.resolvedAt);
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
        active: bookings.filter((b) => OPEN_STATUSES.includes(expireIfLate(b).status)).length,
        completedThisMonth: completed.length,
      },
      money: {
        held: { amount: sum(held, (b) => b.price.total.amount), currency: 'NGN' },
        commissionThisMonth: { amount: sum(completed, (b) => b.price.commission?.amount ?? 0), currency: 'NGN' },
        grossThisMonth: { amount: sum(completed, (b) => b.price.total.amount), currency: 'NGN' },
      },
      devices: {
        online: devices.filter((d) => d.online).length,
        offline: devices.filter((d) => !d.online).length,
      },
      openAlerts: {
        warning: open.filter((a) => a.severity === 'WARNING').length,
        critical: open.filter((a) => a.severity === 'CRITICAL').length,
      },
    });
  }),

  http.get(url('/admin/owners'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const approvalStatus = q.get('approvalStatus');
    const search = q.get('q')?.trim().toLowerCase() ?? '';
    const list: AdminOwner[] = ownerProfiles
      .map((profile) => {
        const user = users.find((u) => u.id === profile.userId);
        if (!user) return null;
        return {
          user,
          profile,
          unitCount: units.filter((u) => u.ownerId === user.id).length,
        };
      })
      .filter((item): item is AdminOwner => item !== null)
      .filter((item) => !approvalStatus || item.profile.approvalStatus === approvalStatus)
      .filter(
        (item) =>
          !search ||
          item.profile.businessName.toLowerCase().includes(search) ||
          item.user.fullName.toLowerCase().includes(search) ||
          item.user.phone.toLowerCase().includes(search),
      )
      .sort((a, b) =>
        approvalStatus === 'PENDING_REVIEW'
          ? a.user.createdAt.localeCompare(b.user.createdAt)
          : b.user.createdAt.localeCompare(a.user.createdAt),
      );
    return HttpResponse.json(paged(request, list));
  }),

  http.post(url('/admin/owners/:id/approve'), ({ params }) => {
    const profile = ownerProfiles.find((p) => p.userId === params.id);
    const user = users.find((u) => u.id === params.id);
    if (!profile || !user) return notFound();
    profile.approvalStatus = 'APPROVED';
    delete profile.rejectionReason;
    user.suspended = false;
    return HttpResponse.json({
      user,
      profile,
      unitCount: units.filter((u) => u.ownerId === user.id).length,
    });
  }),

  http.post(url('/admin/owners/:id/reject'), async ({ params, request }) => {
    const profile = ownerProfiles.find((p) => p.userId === params.id);
    const user = users.find((u) => u.id === params.id);
    if (!profile || !user) return notFound();
    const { reason } = (await request.json().catch(() => ({}))) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a reason.', [{ field: 'reason', message: 'Tell the owner what to fix.' }]);
    }
    profile.approvalStatus = 'REJECTED';
    profile.rejectionReason = reason.trim();
    return HttpResponse.json({
      user,
      profile,
      unitCount: units.filter((u) => u.ownerId === user.id).length,
    });
  }),

  http.get(url('/admin/farmers'), ({ request }) => {
    const search = new URL(request.url).searchParams.get('q')?.trim().toLowerCase() ?? '';
    const list = users
      .filter((u) => u.role === 'FARMER')
      .filter((u) => !search || u.fullName.toLowerCase().includes(search) || u.phone.toLowerCase().includes(search))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return HttpResponse.json(paged(request, list));
  }),

  http.post(url('/admin/users/:id/suspend'), async ({ params, request }) => {
    const user = users.find((u) => u.id === params.id);
    if (!user) return notFound();
    const { reason } = (await request.json().catch(() => ({}))) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a reason.', [{ field: 'reason', message: 'Enter why this account is suspended.' }]);
    }
    user.suspended = true;
    const profile = ownerProfiles.find((p) => p.userId === user.id);
    if (profile) profile.approvalStatus = 'SUSPENDED';
    return HttpResponse.json(user);
  }),

  http.get(url('/admin/units'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const type = q.get('type');
    const status = q.get('status');
    const ownerId = q.get('ownerId');
    const search = q.get('q')?.trim().toLowerCase() ?? '';
    const list = units
      .filter((u) => !type || u.type === type)
      .filter((u) => !status || u.status === status)
      .filter((u) => !ownerId || u.ownerId === ownerId)
      .filter(
        (u) =>
          !search ||
          u.name.toLowerCase().includes(search) ||
          u.ownerName.toLowerCase().includes(search) ||
          (u.stationary?.location.address.toLowerCase().includes(search) ?? false),
      )
      .sort((a, b) =>
        status === 'PENDING_REVIEW' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt),
      );
    return HttpResponse.json(paged(request, list));
  }),

  http.post(url('/admin/units/:id/approve'), ({ params }) => {
    const unit = units.find((u) => u.id === params.id);
    if (!unit) return notFound();
    const owner = ownerProfiles.find((p) => p.userId === unit.ownerId);
    if (owner && owner.approvalStatus !== 'APPROVED') {
      return fail(409, 'CONFLICT', 'Approve this owner first before approving their unit.');
    }
    unit.status = 'ACTIVE';
    delete unit.rejectionReason;
    return HttpResponse.json(unit);
  }),

  http.post(url('/admin/units/:id/reject'), async ({ params, request }) => {
    const unit = units.find((u) => u.id === params.id);
    if (!unit) return notFound();
    const { reason } = (await request.json().catch(() => ({}))) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a reason.', [{ field: 'reason', message: 'Tell the owner why this unit was not approved.' }]);
    }
    unit.status = 'REJECTED';
    unit.rejectionReason = reason.trim();
    return HttpResponse.json(unit);
  }),

  http.get(url('/admin/bookings'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const status = q.get('status');
    const type = q.get('type');
    const from = q.get('from');
    const to = q.get('to');
    const search = q.get('q')?.trim().toLowerCase() ?? '';
    const list = bookings
      .map(expireIfLate)
      .filter((b) => !status || b.status === status)
      .filter((b) => !type || b.type === type)
      .filter((b) => !from || b.createdAt.slice(0, 10) >= from)
      .filter((b) => !to || b.createdAt.slice(0, 10) <= to)
      .filter(
        (b) =>
          !search ||
          b.code.toLowerCase().includes(search) ||
          b.farmer.fullName.toLowerCase().includes(search) ||
          b.farmer.phone.toLowerCase().includes(search) ||
          b.unit.name.toLowerCase().includes(search) ||
          b.unit.ownerName.toLowerCase().includes(search),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return HttpResponse.json(paged(request, list));
  }),

  http.post(url('/admin/bookings/:id/release'), async ({ params, request }) => {
    const booking = bookings.find((b) => b.id === params.id);
    if (!booking) return notFound();
    const { reason } = (await request.json().catch(() => ({}))) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a reason.', [{ field: 'reason', message: 'Explain why this payment is released.' }]);
    }
    if (booking.payment.status !== 'HELD') {
      return fail(409, 'CONFLICT', 'Only held payments can be released.');
    }
    return HttpResponse.json(
      update(booking, {
        status: 'COMPLETED',
        payment: { ...booking.payment, status: 'RELEASED' },
      }),
    );
  }),

  http.post(url('/admin/bookings/:id/refund'), async ({ params, request }) => {
    const booking = bookings.find((b) => b.id === params.id);
    if (!booking) return notFound();
    const { reason } = (await request.json().catch(() => ({}))) as { reason?: string };
    if (!reason?.trim()) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a reason.', [{ field: 'reason', message: 'Explain why this booking is refunded.' }]);
    }
    if (booking.payment.status !== 'HELD') {
      return fail(409, 'CONFLICT', 'Only held payments can be refunded.');
    }
    return HttpResponse.json(
      update(booking, {
        status: 'CANCELLED',
        cancelReason: reason.trim(),
        payment: { ...booking.payment, status: 'REFUNDED' },
      }),
    );
  }),

  http.get(url('/admin/payouts'), ({ request }) => {
    const statusFilter = new URL(request.url).searchParams.get('status');
    const rank = { FAILED: 0, PENDING: 1, PAID: 2 } as const;
    const list: Payout[] = bookings
      .filter((b) => b.payment.status === 'RELEASED')
      .map((b) => {
        const failed = !!payoutFailures[b.id];
        const paid = !failed && Date.now() - Date.parse(b.updatedAt) > 60 * 60_000;
        const status: Payout['status'] = failed ? 'FAILED' : paid ? 'PAID' : 'PENDING';
        return {
          id: `${b.id.slice(0, -4)}9${b.id.slice(-3)}`,
          bookingId: b.id,
          bookingCode: b.code,
          ownerName: b.unit.ownerName,
          amount: b.price.ownerPayout!,
          commission: b.price.commission!,
          status,
          ...(paid ? { paidAt: new Date(Date.parse(b.updatedAt) + 60 * 60_000).toISOString() } : {}),
        };
      })
      .filter((p) => !statusFilter || p.status === statusFilter)
      .sort((a, b) => rank[a.status] - rank[b.status]);
    return HttpResponse.json(paged(request, list));
  }),

  http.get(url('/admin/devices'), ({ request }) => {
    const sorted = [...devices].sort((a, b) => Number(a.online) - Number(b.online));
    return HttpResponse.json(paged(request, sorted));
  }),

  http.post(url('/admin/devices'), async ({ request }) => {
    const { serial } = (await request.json().catch(() => ({}))) as { serial?: string };
    const clean = serial?.trim().toUpperCase();
    if (!clean || clean.length < 3) {
      return fail(422, 'VALIDATION_FAILED', 'Enter a serial number.', [
        { field: 'serial', message: 'Enter at least 3 characters, like SG-DEV-005.' },
      ]);
    }
    if (devices.some((d) => d.serial.toUpperCase() === clean)) {
      return fail(409, 'CONFLICT', 'A device with this serial number is already registered.');
    }
    const device: Device = {
      id: crypto.randomUUID(),
      serial: clean,
      online: false,
    };
    devices.unshift(device);
    return HttpResponse.json(
      {
        device,
        mqtt: {
          username: clean.toLowerCase(),
          password: `jsg_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`,
          readingsTopic: `sg/devices/${clean}/readings`,
          statusTopic: `sg/devices/${clean}/status`,
        },
      },
      { status: 201 },
    );
  }),

  http.post(url('/admin/devices/:id/link'), async ({ params, request }) => {
    const device = devices.find((d) => d.id === params.id);
    if (!device) return notFound();
    const { unitId } = (await request.json().catch(() => ({}))) as { unitId?: string };
    const unit = units.find((u) => u.id === unitId);
    if (!unit) return notFound();
    if (unit.status !== 'ACTIVE') {
      return fail(409, 'CONFLICT', 'Only approved live units can be linked to a device.');
    }
    if (unit.deviceId && unit.deviceId !== device.id) {
      return fail(409, 'CONFLICT', `${unit.name} already has a device linked.`);
    }
    if (device.unitId && device.unitId !== unit.id) {
      const prev = units.find((u) => u.id === device.unitId);
      if (prev) delete prev.deviceId;
    }
    device.unitId = unit.id;
    device.unitName = unit.name;
    unit.deviceId = device.id;
    if (device.latestReading) device.latestReading.unitId = unit.id;
    return HttpResponse.json(device);
  }),

  http.post(url('/admin/devices/:id/unlink'), ({ params }) => {
    const device = devices.find((d) => d.id === params.id);
    if (!device) return notFound();
    if (device.unitId) {
      const prev = units.find((u) => u.id === device.unitId);
      if (prev) delete prev.deviceId;
    }
    delete device.unitId;
    delete device.unitName;
    return HttpResponse.json(device);
  }),

  http.get(url('/admin/alerts'), ({ request }) => {
    const q = new URL(request.url).searchParams;
    const openParam = q.get('open');
    const unitId = q.get('unitId');
    const severityRank = { CRITICAL: 0, WARNING: 1 } as const;
    const list = alerts
      .filter((a) => (openParam === 'true' ? !a.resolvedAt : openParam === 'false' ? !!a.resolvedAt : true))
      .filter((a) => !unitId || a.unitId === unitId)
      .sort((a, b) => {
        const s = severityRank[a.severity] - severityRank[b.severity];
        return s !== 0 ? s : b.createdAt.localeCompare(a.createdAt);
      });
    return HttpResponse.json(paged(request, list));
  }),

  http.post(url('/alerts/:id/acknowledge'), ({ params }) => {
    const alert = alerts.find((a) => a.id === params.id);
    if (!alert) return notFound();
    alert.acknowledgedAt ??= new Date().toISOString();
    return HttpResponse.json(alert);
  }),

  http.get(url('/admin/settings'), () => HttpResponse.json(adminSettings)),

  http.patch(url('/admin/settings'), async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as Partial<Settings>;
    if (
      body.commissionRatePct !== undefined &&
      (typeof body.commissionRatePct !== 'number' || Number.isNaN(body.commissionRatePct) || body.commissionRatePct < 0 || body.commissionRatePct > 100)
    ) {
      return fail(422, 'VALIDATION_FAILED', 'Check the commission rate.', [
        { field: 'commissionRatePct', message: 'Enter a percentage from 0 to 100.' },
      ]);
    }
    Object.assign(adminSettings, body);
    return HttpResponse.json(adminSettings);
  }),
];
