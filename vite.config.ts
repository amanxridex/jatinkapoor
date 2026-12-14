import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localApiPlugin(): Plugin {
  return {
    name: 'local-api-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api')) return next();
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');
          let parsedBody: unknown = undefined;
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = rawBody;
            }
          }
          const mod = await server.ssrLoadModule('/api/index.ts');
          const apiReq = Object.assign(req, { body: parsedBody });
          const apiRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return apiRes;
            },
            json(data: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json');
              }
              res.end(JSON.stringify(data));
              return apiRes;
            },
          });
          await mod.default(apiReq, apiRes);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  server: {
    port: 5173,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});
