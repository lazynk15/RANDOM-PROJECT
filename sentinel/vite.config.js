import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is our dev server + bundler. The React plugin adds JSX support and
// "fast refresh" (edits appear in the browser without losing state).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: false },
});
