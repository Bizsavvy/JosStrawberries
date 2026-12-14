// One place to read build-time settings. See .env.example.

const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const env = {
  apiBaseUrl: trimSlash(import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'),
  socketUrl: trimSlash(import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3000'),
  useMocks: import.meta.env.VITE_USE_MOCKS === 'true',
};
