import { createApp } from '@opticarm/application';
import { startServer } from './server.js';

const app = createApp();
const started = await startServer(app);

const shutdown = async (): Promise<void> => {
  await started.instance.close();
  await app.close();
};

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
