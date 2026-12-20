import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';

export const BCRYPT_COST = 12;

export interface SeedAdminOptions {
  email?: string;
  password?: string;
  name?: string;
}

export interface SeedAdminResult {
  id: string;
  email: string;
  role: 'admin' | 'editor';
}

export async function seedAdmin(
  options: SeedAdminOptions = {}
): Promise<SeedAdminResult> {
  const email = (options.email ?? env.ADMIN_SEED_EMAIL).trim().toLowerCase();
  const password = options.password ?? env.ADMIN_SEED_PASSWORD;
  const name = (options.name ?? 'DigiTech Administrator').trim();

  if (!email) {
    throw new Error('ADMIN_SEED_EMAIL is required to seed the admin account');
  }

  if (!password || password.trim().length < 8) {
    throw new Error(
      'ADMIN_SEED_PASSWORD (at least 8 characters) is required to seed the admin account'
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const user = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name,
        email,
        passwordHash,
        role: 'admin',
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  return {
    id: String(user._id),
    email: user.email,
    role: user.role,
  };
}

async function runCli(): Promise<void> {
  try {
    await connectDatabase();
    const result = await seedAdmin();
    console.log(`Seeded admin account: ${result.email} (${result.role})`);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    console.error('Admin seed failed:', err);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

if (require.main === module) {
  void runCli();
}
