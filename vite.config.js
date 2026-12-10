import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ command }) => ({
  plugins: [vue()],
  // GitHub Actions deploys to /movie1/, while Cloudflare Pages (CF_PAGES=1) deploys to /
  base:
    process.env.VITE_BASE ||
    (command === 'build' && process.env.GITHUB_ACTIONS && !process.env.CF_PAGES ? '/movie1/' : '/'),
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          hls: ['hls.js'],
          vue: ['vue', 'vue-router']
        }
      }
    }
  }
}));
