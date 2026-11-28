import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { erstelleApi } from './server/api.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'GEMINI_');
  const api = erstelleApi({
    apiKey: (env.GEMINI_API_KEY ?? '').trim(),
    modell: env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  });
  const leseApi: Plugin = {
    name: 'leseregal-api',
    configureServer(server) {
      server.middlewares.use(api);
    },
    configurePreviewServer(server) {
      server.middlewares.use(api);
    },
  };
  return { plugins: [react(), leseApi] };
});
