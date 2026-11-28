import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is our dev server + bundler. The React plugin adds JSX support and
// "fast refresh" (edits appear in the browser without losing state).
// `base` is the URL prefix the app is served from. Locally it's "/".
// On GitHub Pages it's "/RANDOM-PROJECT/" — the deploy workflow sets BASE_PATH.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  server: { port: 5173, open: false },
});
