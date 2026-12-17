import { adminSettings, alerts, bookings, devices, ownerProfiles, payments, units, users } from './data';

// The mock data lives in memory, so a page load used to reset it: new
// accounts, bookings and payments were lost on reload and on the trip to the
// demo checkout page. We keep a copy in this tab's sessionStorage instead.
// Close the tab to start again from the seed data.

// Bump the version when the seed data in data.ts changes, so tabs drop old saved data.
const KEY = 'jsg.mockDb.v3';
const tables = { users, ownerProfiles, units, bookings, devices, alerts };

/** Puts the saved rows back into the seed arrays, in place. */
export function loadDb() {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return;
  try {
    const db = JSON.parse(raw) as Record<string, unknown>;
    for (const [name, rows] of Object.entries(tables) as [string, unknown[]][]) {
      const saved = db[name];
      if (Array.isArray(saved)) rows.splice(0, rows.length, ...saved);
    }
    if (db.adminSettings && typeof db.adminSettings === 'object') {
      Object.assign(adminSettings, db.adminSettings);
    }
    payments.clear();
    for (const [reference, payment] of (db.payments as [string, never][] | undefined) ?? []) payments.set(reference, payment);
  } catch {
    sessionStorage.removeItem(KEY);
  }
}

export function saveDb() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...tables, adminSettings, payments: [...payments] }));
  } catch {
    // Storage full or blocked: the mocks still work for this page load.
  }
}
