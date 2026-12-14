import type { Tokens } from './types';

// The access token lives only in memory, so a script that reads storage
// cannot take it. The refresh token is kept in localStorage, so a page
// reload keeps the user logged in: the first request returns 401, the API
// client refreshes once, and the request runs again.
const REFRESH_KEY = 'jsg.refreshToken';

let accessToken: string | null = null;
const logoutListeners = new Set<() => void>();

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

/** Call after log-in, register, OTP verify or refresh. */
export function setTokens(tokens: Tokens) {
  accessToken = tokens.accessToken;
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function clearTokens() {
  accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
}

/** Runs when the session ends because a refresh failed. Returns an unsubscribe function. */
export function onSessionEnded(listener: () => void) {
  logoutListeners.add(listener);
  return () => {
    logoutListeners.delete(listener);
  };
}

export function endSession() {
  clearTokens();
  logoutListeners.forEach((listener) => listener());
}
