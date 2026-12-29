import fs from 'node:fs';
import type { Server } from 'node:http';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { Category } from '../models/Category';
import { User } from '../models/User';
import { seedAdmin } from './seedAdmin';
import { seedCatalog } from './seedCatalog';

const DB_PATH = path.resolve(__dirname, '../../.mongo-data');

let mongoServer: MongoMemoryServer | null = null;
let httpServer: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Stopping API server and local MongoDB...`);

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
    if (mongoServer) {
      await mongoServer.stop();
    }
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
}

async function startLocalDev(): Promise<void> {
  fs.mkdirSync(DB_PATH, { recursive: true });

  console.log(`Starting local MongoDB with persistent storage at ${DB_PATH}...`);
  mongoServer = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: 'digitech',
      dbPath: DB_PATH,
      storageEngine: 'wiredTiger',
      launchTimeout: 60000,
    },
  });

  const uri = mongoServer.getUri('digitech');
  console.log(`Local MongoDB ready at ${uri}`);

  await connectDatabase(uri);

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    const seeded = await seedCatalog();
    console.log(
      `Seeded ${seeded.categoriesSeeded} categories and ${seeded.productsSeeded} products.`
    );
  }

  const adminCount = await User.countDocuments({ role: 'admin' });
  if (adminCount === 0) {
    const admin = await seedAdmin();
    console.log(`Seeded admin account: ${admin.email} (${admin.role})`);
  }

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
}

void startLocalDev().catch(async (err) => {
  console.error('Failed to start local dev environment:', err);
  await disconnectDatabase().catch(() => undefined);
  if (mongoServer) {
    await mongoServer.stop().catch(() => undefined);
  }
  process.exit(1);
});
