import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const basePath = process.env.VITE_BASE_PATH || env.VITE_BASE_PATH || '/';

  return {
    base: basePath,
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('@tiptap') || id.includes('prosemirror')) return 'editor';
            if (id.includes('motion') || id.includes('framer-motion')) return 'motion';
            if (id.includes('lucide-react') || id.includes('date-fns')) return 'ui-utils';
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) {
              return 'react-vendor';
            }
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
