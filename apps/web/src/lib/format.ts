import type { Money } from './types';

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

/** The API sends money as whole kobo. 7000000 kobo shows as ₦70,000. */
export function formatMoney(money: Money) {
  return naira.format(money.amount / 100);
}

const watDateTime = new Intl.DateTimeFormat('en-NG', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Lagos',
});

/** The API sends UTC times. Users see West Africa Time. */
export function formatDateTime(iso: string) {
  return watDateTime.format(new Date(iso));
}

// ---------------------------------------------------------------- Dates
// Booking dates are plain dates ("2026-12-16") with no time zone.

const dayMonth = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayOnly = new Intl.DateTimeFormat('en-NG', { day: 'numeric', timeZone: 'UTC' });

/** "2026-12-16" → "16 Dec" */
export function formatDay(date: string) {
  return dayMonth.format(new Date(`${date}T00:00:00Z`));
}

/** "16–23 Dec", or "30 Dec – 2 Jan" across months. */
export function formatDayRange(from: string, to: string) {
  if (from.slice(0, 7) === to.slice(0, 7)) {
    return `${dayOnly.format(new Date(`${from}T00:00:00Z`))}–${formatDay(to)}`;
  }
  return `${formatDay(from)} – ${formatDay(to)}`;
}

/** Whole days between two plain dates. 16 to 23 December is 7 days. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Adds days to a plain date. */
export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Today's date in Nigeria, as a plain date. */
export function todayInLagos() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date());
}

// ---------------------------------------------------------------- Sizes

const whole = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

/** 4500 → "4,500 kg" */
export const formatKg = (kg: number) => `${whole.format(kg)} kg`;

/** 0.4 → "Under 1 km away", 11.73 → "11.7 km away" */
export const formatDistance = (km: number) => (km < 1 ? 'Under 1 km away' : `${km.toFixed(1)} km away`);
