import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { daysBetween } from '@/lib/format';

/**
 * A cold room search, as it travels in the URL between the search, results
 * and unit details screens. Keeping it in the URL means a farmer can go back,
 * reload or share a link and still see the same search.
 */
export interface ColdRoomSearch {
  place: string;
  lat: number;
  lng: number;
  produce: string;
  kg: number;
  from: string;
  to: string;
  radiusKm: number;
}

export const DEFAULT_RADIUS_KM = 50;

const isDate = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Reads a complete search from the URL, or null if anything is missing. */
export function readSearch(params: URLSearchParams): ColdRoomSearch | null {
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const kg = Number(params.get('kg'));
  const from = params.get('from');
  const to = params.get('to');
  const produce = params.get('produce');
  if (!params.get('lat') || !params.get('lng') || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (!(kg > 0) || !produce || !isDate(from) || !isDate(to) || daysBetween(from, to) < 1) return null;
  return {
    place: params.get('place') || 'your location',
    lat,
    lng,
    produce,
    kg,
    from,
    to,
    radiusKm: Number(params.get('radius')) || DEFAULT_RADIUS_KM,
  };
}

export function searchToParams(s: ColdRoomSearch) {
  const params = new URLSearchParams({
    place: s.place,
    lat: String(s.lat),
    lng: String(s.lng),
    produce: s.produce,
    kg: String(s.kg),
    from: s.from,
    to: s.to,
  });
  if (s.radiusKm !== DEFAULT_RADIUS_KM) params.set('radius', String(s.radiusKm));
  return params;
}

export const paths = {
  search: '/farmer/search',
  results: '/farmer/search/cold-rooms',
  unit: (id: string) => `/farmer/units/${id}`,
  /** Review and pay. Carries the search in the URL, like the details screen. */
  book: (unitId: string) => `/farmer/book/${unitId}`,
  bookings: '/farmer/bookings',
  booking: (id: string) => `/farmer/bookings/${id}`,
  paymentReturn: (id: string) => `/farmer/bookings/${id}/payment-return`,
  logIn: '/login',
};

/** The results screen and the unit details screen share this query (and its cache). */
export function coldRoomSearchQuery(s: ColdRoomSearch) {
  const query = {
    lat: s.lat,
    lng: s.lng,
    radiusKm: s.radiusKm,
    produceTypeId: s.produce,
    quantityKg: s.kg,
    startDate: s.from,
    endDate: s.to,
  };
  return queryOptions({
    queryKey: ['units', 'search', 'stationary', query],
    queryFn: () => unwrap(api.GET('/units/search/stationary', { params: { query } })),
  });
}

export function produceTypesQuery() {
  return queryOptions({
    queryKey: ['produce-types'],
    queryFn: () => unwrap(api.GET('/produce-types')),
    staleTime: Infinity,
  });
}
