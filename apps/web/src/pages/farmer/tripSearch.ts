import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { nearestPlace } from '@/lib/places';

/**
 * A vehicle search, as it travels in the URL between the search, results and
 * review screens (like the cold room search). Times are Lagos time.
 */
export interface TripSearch {
  pickup: string;
  pickupLat: number;
  pickupLng: number;
  dropoff: string;
  dropoffLat: number;
  dropoffLng: number;
  produce: string;
  kg: number;
  date: string;
  time: string;
}

export const tripPaths = {
  results: '/farmer/search/vehicles',
  /** Review and pay for a trip. Carries the search in the URL. */
  book: (unitId: string) => `/farmer/book-trip/${unitId}`,
};

const isDate = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v: string | null): v is string => !!v && /^\d{2}:\d{2}$/.test(v);

/** Reads a complete trip search from the URL, or null if anything is missing. */
export function readTripSearch(params: URLSearchParams): TripSearch | null {
  const nums = ['pLat', 'pLng', 'dLat', 'dLng'].map((k) => (params.get(k) ? Number(params.get(k)) : NaN));
  const [pickupLat, pickupLng, dropoffLat, dropoffLng] = nums as [number, number, number, number];
  const kg = Number(params.get('kg'));
  const date = params.get('date');
  const time = params.get('time');
  const produce = params.get('produce');
  if (nums.some(Number.isNaN) || !(kg > 0) || !produce || !isDate(date) || !isTime(time)) return null;
  return {
    pickup: params.get('pickup') || 'Your location',
    pickupLat,
    pickupLng,
    dropoff: params.get('dropoff') || 'Drop-off',
    dropoffLat,
    dropoffLng,
    produce,
    kg,
    date,
    time,
  };
}

export function tripToParams(s: TripSearch) {
  return new URLSearchParams({
    type: 'MOBILE',
    pickup: s.pickup,
    pLat: String(s.pickupLat),
    pLng: String(s.pickupLng),
    dropoff: s.dropoff,
    dLat: String(s.dropoffLat),
    dLng: String(s.dropoffLng),
    produce: s.produce,
    kg: String(s.kg),
    date: s.date,
    time: s.time,
  });
}

/** Lagos is UTC+1 all year (no daylight saving). */
export const pickupAtIso = (s: Pick<TripSearch, 'date' | 'time'>) => new Date(`${s.date}T${s.time}:00+01:00`).toISOString();

export function tripSearchQuery(s: TripSearch) {
  const query = {
    pickupLat: s.pickupLat,
    pickupLng: s.pickupLng,
    dropoffLat: s.dropoffLat,
    dropoffLng: s.dropoffLng,
    pickupAt: pickupAtIso(s),
    produceTypeId: s.produce,
    quantityKg: s.kg,
  };
  return queryOptions({
    queryKey: ['units', 'search', 'mobile', query],
    queryFn: () => unwrap(api.GET('/units/search/mobile', { params: { query } })),
  });
}

const place = (name: string, lat: number, lng: number) => ({
  lat,
  lng,
  address: name,
  state: nearestPlace(lat, lng).state,
});

/** The body for POST /bookings/quote and POST /bookings. */
export const tripBody = (unitId: string, s: TripSearch) => ({
  unitId,
  produceTypeId: s.produce,
  quantityKg: s.kg,
  pickupAt: pickupAtIso(s),
  pickup: place(s.pickup, s.pickupLat, s.pickupLng),
  dropoff: place(s.dropoff, s.dropoffLat, s.dropoffLng),
});
