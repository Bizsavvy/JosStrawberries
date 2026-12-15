// One place to read build-time settings. See .env.example.

const trimSlash = (url: string) => url.replace(/\/+$/, '');

// The demo build (`npm run build:demo`, used by Vercel) always runs on mock data,
// with the mock API on the site's own address. It needs no .env file.
const demo = import.meta.env.MODE === 'demo';

export const env = {
  apiBaseUrl: trimSlash(import.meta.env.VITE_API_BASE_URL ?? (demo ? '/api/v1' : 'http://localhost:3000/api/v1')),
  socketUrl: trimSlash(import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3000'),
  useMocks: demo || import.meta.env.VITE_USE_MOCKS === 'true',
};
