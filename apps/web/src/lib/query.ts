import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry network faults and 5xx once. A 4xx will not change on retry.
      retry: (failureCount, error) =>
        failureCount < 1 && !(error instanceof ApiError && error.status < 500),
      // Weak networks: do not refetch every time the tab gets focus.
      refetchOnWindowFocus: false,
    },
  },
});
