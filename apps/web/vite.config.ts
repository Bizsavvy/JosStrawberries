import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The backend's CORS_ORIGINS list includes this port.
    port: 5173,
    strictPort: true,
  },
});
