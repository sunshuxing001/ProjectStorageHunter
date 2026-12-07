import { context, createServer, getServerPort, reddit, redis } from '@devvit/web/server';
import { createApp } from './app.js';

const app = createApp({
  redis,
  reddit,
  getContext: () => context,
});

const server = createServer(app);
server.on('error', (err) => {
  console.error(`Devvit server error: ${err.stack || err.message}`);
});
server.listen(getServerPort());
