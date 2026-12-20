import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { User, type UserRole } from '../../models/User';

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lastLoginAt?: Date;
}

export interface LoginResult {
  token: string;
  user: AuthUserDto;
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash'
  );

  if (!user || user.isActive !== true) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    }
  );

  return {
    token,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getUserProfile(userId: string): Promise<AuthUserDto> {
  const user = await User.findById(userId)
    .select('name email role isActive lastLoginAt')
    .lean();

  if (!user || user.isActive !== true) {
    throw new AppError(401, 'UNAUTHORIZED', 'Account is inactive or not found');
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
  };
}
