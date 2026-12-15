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
