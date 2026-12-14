import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { router } from './app/router';
import { queryClient } from './lib/query';
import { env } from './lib/env';
import { Toaster } from './components/ui/sonner';
import './index.css';

async function startMocks() {
  if (!env.useMocks) return;
  // Loaded only when mocks are on, so the real build does not download them.
  const { worker } = await import('./mocks/browser');
  await worker.start({
    quiet: true,
    // Warn only about API calls that no handler answers, not about app files.
    onUnhandledFrame({ frame, defaults }) {
      const request = (frame.data as { request?: Request } | undefined)?.request;
      if (frame.protocol === 'http' && request?.url.startsWith(env.apiBaseUrl)) {
        defaults.warn();
      }
    },
  });
}

startMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster />
      </QueryClientProvider>
    </StrictMode>,
  );
});
