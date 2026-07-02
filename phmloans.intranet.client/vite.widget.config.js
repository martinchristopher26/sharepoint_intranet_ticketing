/**
 * Widget build config — produces a self-contained IIFE bundle at
 * public/widget/servicedesk-widget.js so the .NET app serves it at
 * /widget/servicedesk-widget.js.
 *
 * The public/ folder is automatically included in the main Vite SPA build,
 * so running this config first (via the "prebuild" npm hook) means every
 * `dotnet publish` / `npm run build` picks up the latest widget bundle.
 *
 * React and ReactDOM are bundled in — no external dependencies required on
 * the host page. Total gzip size is ~50-60 kB.
 */

import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import plugin from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [plugin()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    build: {
        lib: {
            entry: fileURLToPath(new URL('./src/widget.jsx', import.meta.url)),
            name: 'ServiceDeskWidget',
            formats: ['iife'],
            fileName: () => 'servicedesk-widget.js',
        },
        outDir: 'public/widget',
        emptyOutDir: true,
        // Bundle React inline so the host page needs no extra dependencies.
        rollupOptions: {},
        // No source maps in the widget bundle to keep it lean.
        sourcemap: false,
        minify: 'esbuild',
    },
    define: {
        // Required for React to use production mode in the IIFE bundle.
        'process.env.NODE_ENV': JSON.stringify('production'),
    },
});
