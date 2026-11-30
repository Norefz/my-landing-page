import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import githubActivity from './api/github-activity.js';
import contact from './api/contact.js';

function localApi() {
  return {
    name: 'portfolio-local-api',
    configureServer(server) {
      server.middlewares.use('/api/github-activity', (req, res) => githubActivity(req, res));
      server.middlewares.use('/api/contact', (req, res) => contact(req, res));
    },
  };
}

export default defineConfig(({ mode }) => {
  const localEnvironment = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(localEnvironment)) {
    if (!(key in process.env)) process.env[key] = value;
  }

  return {
    plugins: [react(), tailwindcss(), localApi()],
  };
});
