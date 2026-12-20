import type { Server } from 'node:http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';

let httpServer: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}. Shutting down gracefully...`);

  try {
    if (httpServer) {
      await new Promise<void>((resolve, reject) => {
        httpServer!.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
}

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    const app = createApp();

    httpServer = app.listen(env.PORT, () => {
      console.log(
        `DigiTech API server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
      );
    });

    process.on('SIGINT', () => {
      void shutdown('SIGINT');
    });
    process.on('SIGTERM', () => {
      void shutdown('SIGTERM');
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

void startServer();
