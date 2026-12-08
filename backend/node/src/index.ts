import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(`Node.js Payment & Notification Service running on http://localhost:${env.port}`);
});
