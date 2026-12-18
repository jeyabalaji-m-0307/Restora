import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const rootDir = import.meta.dirname ?? process.cwd();
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname ?? process.cwd(), '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                priority: 40,
                test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              },
              {
                name: 'vendor-three',
                priority: 35,
                test: /[\\/]node_modules[\\/](three|@types[\\/]three)[\\/]/,
              },
              {
                name: 'vendor-charts',
                priority: 30,
                test: /[\\/]node_modules[\\/](recharts|d3-|victory-vendor)[\\/]/,
              },
              {
                name: 'vendor-pdf',
                priority: 28,
                test: /[\\/]node_modules[\\/](jspdf|fflate|fast-png|iobuffer)[\\/]/,
              },
              {
                name: 'vendor-motion',
                priority: 25,
                test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/,
              },
              {
                name: 'vendor-supabase',
                priority: 20,
                test: /[\\/]node_modules[\\/]@supabase[\\/]/,
              },
              {
                name: 'vendor-icons',
                priority: 15,
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
              },
              {
                name: 'vendor-extras',
                priority: 14,
                test: /[\\/]node_modules[\\/](@google[\\/]genai|qrcode\.react|zod)[\\/]/,
              },
              {
                name: 'restora-hooks',
                priority: 13,
                test: /[\\/]src[\\/]hooks[\\/]/,
              },
              {
                name: 'restora-services',
                priority: 12,
                test: /[\\/]src[\\/]services[\\/]/,
              },
              {
                name: 'restora-lib',
                priority: 11,
                test: /[\\/]src[\\/]lib[\\/]/,
              },
              {
                name: 'hospitality-data',
                priority: 10,
                test: /[\\/]src[\\/]data[\\/]/,
              },
            ],
          },
        },
      },
    },
    server: {
      // Listen on all local network interfaces so mobile devices on the same Wi-Fi can connect cleanly
      host: true,
      port: 3000,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
