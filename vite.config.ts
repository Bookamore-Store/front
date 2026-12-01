import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';

const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN;
const sentryRelease = process.env.SENTRY_RELEASE;

const canUploadSourceMaps = Boolean(
  sentryAuthToken && sentryRelease
);

// https://vite.dev/config/
export default defineConfig({
<<<<<<< ours
  plugins: [react(), tailwindcss()],
=======
  define: {
    'import.meta.env.VITE_SENTRY_RELEASE':
      JSON.stringify(sentryRelease ?? ''),
  },

  plugins: [
    react(),
    tailwindcss(),

    ...(canUploadSourceMaps
      ? [
          sentryVitePlugin({
            org: 'boookamorestore',
            project: 'bookamorestore',
            authToken: sentryAuthToken,

            release: {
              name: sentryRelease,
              inject: true,
            },

            sourcemaps: {
              assets: './dist/assets/**',
              filesToDeleteAfterUpload: './dist/**/*.map',
            },

            telemetry: false,
          }),
        ]
      : []),
  ],

  build: {
    sourcemap: canUploadSourceMaps ? 'hidden' : false,
  },

  optimizeDeps: {
    include: ['heic-convert/browser'],
  },

>>>>>>> theirs
  server: {
    allowedHosts: true,
    host: '0.0.0.0',
    port: 3000,

    hmr: {
      port: 3000,
      host: 'localhost',
    },

    proxy: {
      '/api/v1': {
        target: 'https://dev.bookamore.store',
        changeOrigin: true,

        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader(
              'Origin',
              'https://dev.bookamore.store'
            );
          });
        },
      },
    },
  },

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@app': path.resolve(__dirname, './src/app'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@modules': path.resolve(__dirname, './src/modules'),
      '@shared': path.resolve(__dirname, './src/shared'),
      '@types': path.resolve(__dirname, './src/types'),
      '@store': path.resolve(__dirname, './src/store'),
      '@api': path.resolve(__dirname, './src/store/api'),
    },
  },
});