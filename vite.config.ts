import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { erstelleApi } from './server/api.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'OPENAI_');
  const api = erstelleApi({
    apiKey: (env.OPENAI_API_KEY ?? '').trim(),
    modell: env.OPENAI_MODEL?.trim() || 'gpt-5.4-mini',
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
