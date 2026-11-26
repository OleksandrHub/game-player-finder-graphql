import type { Types } from 'mongoose';
import { badInput, translateMongoError, unauthenticated } from '../errors.js';
import { UserModel, type UserDoc } from '../models/index.js';
import { hashPassword, verifyPassword } from './password.js';
import { createRefreshToken, hashRefreshToken, signAccessToken } from './tokens.js';

const MAX_REFRESH_TOKENS = 5;

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: UserDoc;
}

export interface RegisterData {
  nickname: string;
  email: string;
  password: string;
  city?: string;
  languages?: string[];
}

async function issueTokens(user: UserDoc): Promise<AuthResult> {
  const refresh = createRefreshToken();
  await UserModel.updateOne(
    { _id: user._id },
    { $pull: { refreshTokens: { expiresAt: { $lt: new Date() } } } },
  );
  await UserModel.updateOne(
    { _id: user._id },
    {
      $push: {
        refreshTokens: {
          $each: [{ tokenHash: refresh.tokenHash, expiresAt: refresh.expiresAt }],
          $slice: -MAX_REFRESH_TOKENS,
        },
      },
    },
  );
  const accessToken = await signAccessToken(user._id.toString());
  return { accessToken, refreshToken: refresh.token, user };
}

export async function register(data: RegisterData): Promise<AuthResult> {
  const user = new UserModel({
    nickname: data.nickname,
    email: data.email,
    city: data.city,
    languages: data.languages,
  });
  user.set('password', data.password);
  try {
    await user.save();
  } catch (error) {
    throw translateMongoError(error);
  }
  return issueTokens(user);
}

export async function login(email: string, password: string): Promise<AuthResult> {
  if (!password) {
    throw badInput('Пароль обовʼязковий', 'password');
  }
  const user = await UserModel.findOne({ email: email.trim().toLowerCase() }).select(
    '+passwordHash',
  );
  let valid = false;
  if (user?.passwordHash) {
    valid = await verifyPassword(password, user.passwordHash);
  } else {
    await hashPassword(password);
  }
  if (!user || !valid) {
    throw unauthenticated('Невірна пошта або пароль');
  }
  return issueTokens(user);
}

export async function refresh(refreshToken: string): Promise<AuthResult> {
  const tokenHash = hashRefreshToken(refreshToken);
  const user = await UserModel.findOneAndUpdate(
    { refreshTokens: { $elemMatch: { tokenHash, expiresAt: { $gt: new Date() } } } },
    { $pull: { refreshTokens: { tokenHash } } },
  );
  if (!user) {
    throw unauthenticated('Токен оновлення недійсний або прострочений');
  }
  return issueTokens(user);
}

export async function logout(refreshToken: string): Promise<boolean> {
  const tokenHash = hashRefreshToken(refreshToken);
  await UserModel.updateOne(
    { 'refreshTokens.tokenHash': tokenHash },
    { $pull: { refreshTokens: { tokenHash } } },
  );
  return true;
}

export async function logoutAll(userId: Types.ObjectId): Promise<boolean> {
  await UserModel.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
  return true;
}
