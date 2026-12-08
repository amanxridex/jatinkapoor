import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Node.js Payment & Notification Service running on http://localhost:${env.port}`);
  });
}

export default app;
