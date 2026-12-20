process.env.NODE_ENV = 'test';

import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { seedCatalog, type SeedCatalogResult } from '../src/scripts/seedCatalog';

let mongoServer: MongoMemoryServer | null = null;
let mongoUri: string | null = null;

export function createTestApp(): Express {
  return createApp();
}

export async function setupTestDatabase(): Promise<string> {
  if (!mongoServer) {
    mongoServer = await MongoMemoryServer.create();
    mongoUri = mongoServer.getUri();
  }

  await connectDatabase(mongoUri!);
  return mongoUri!;
}

export function getTestMongoUri(): string | null {
  return mongoUri;
}

export async function clearCollections(): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
}

export async function teardownTestDatabase(): Promise<void> {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
    mongoUri = null;
  }
}

export async function seedCatalogFixture(): Promise<SeedCatalogResult> {
  return seedCatalog();
}

export function registerTestDatabaseHooks(): void {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    if (mongoose.connection.readyState !== 1 && mongoUri) {
      await connectDatabase(mongoUri);
    }
    await clearCollections();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });
}
