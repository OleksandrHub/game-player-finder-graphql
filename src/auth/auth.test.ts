import { SignJWT } from 'jose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from '../server.js';
import { execute } from '../test/api.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import { UserModel } from '../models/index.js';
import { signAccessToken } from './tokens.js';

const server = createServer();

beforeAll(async () => {
  await startTestDb();
  await server.start();
}, 120_000);
afterAll(async () => {
  await server.stop();
  await stopTestDb();
});
beforeEach(clearTestDb);

const REGISTER = `mutation ($input: RegisterInput!) {
  register(input: $input) { accessToken refreshToken user { id nickname email } }
}`;
const LOGIN = `mutation ($email: String!, $password: String!) {
  login(email: $email, password: $password) { accessToken refreshToken user { id } }
}`;
const REFRESH = `mutation ($token: String!) {
  refreshToken(refreshToken: $token) { accessToken refreshToken }
}`;
const ME = `query { me { id nickname email } }`;

const input = { nickname: 'olena', email: 'Olena@Example.com', password: 'password123' };

async function registerUser() {
  const result = await execute(server, REGISTER, { input });
  return result.data!.register as {
    accessToken: string;
    refreshToken: string;
    user: { id: string; nickname: string; email: string };
  };
}

describe('register', () => {
  it('створює користувача й повертає пару токенів', async () => {
    const auth = await registerUser();
    expect(auth.user.nickname).toBe('olena');
    expect(auth.user.email).toBe('olena@example.com');
    expect(auth.accessToken.split('.')).toHaveLength(3);
    expect(auth.refreshToken.length).toBeGreaterThan(30);
  });

  it('зберігає лише хеш токена оновлення', async () => {
    const auth = await registerUser();
    const stored = await UserModel.findById(auth.user.id).select('+refreshTokens');
    expect(stored?.refreshTokens).toHaveLength(1);
    expect(stored?.refreshTokens[0]?.tokenHash).not.toBe(auth.refreshToken);
  });

  it('відхиляє короткий пароль і повтор пошти', async () => {
    const weak = await execute(server, REGISTER, { input: { ...input, password: 'short' } });
    expect(weak.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    await registerUser();
    const duplicate = await execute(server, REGISTER, { input: { ...input, nickname: 'other' } });
    expect(duplicate.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});

describe('login', () => {
  it('входить за поштою без урахування регістру', async () => {
    await registerUser();
    const result = await execute(server, LOGIN, {
      email: 'OLENA@example.com',
      password: 'password123',
    });
    expect(result.errors).toBeUndefined();
    expect(result.data!.login.accessToken).toBeTruthy();
  });

  it('однаково відхиляє хибний пароль і невідому пошту', async () => {
    await registerUser();
    const wrongPassword = await execute(server, LOGIN, {
      email: input.email,
      password: 'wrong-password',
    });
    const unknownEmail = await execute(server, LOGIN, {
      email: 'none@example.com',
      password: 'password123',
    });
    expect(wrongPassword.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    expect(unknownEmail.errors?.[0]?.message).toBe(wrongPassword.errors?.[0]?.message);
  });
});

describe('me і токен доступу', () => {
  it('повертає поточного користувача з поштою за дійсним токеном', async () => {
    const auth = await registerUser();
    const result = await execute(server, ME, undefined, auth.accessToken);
    expect(result.data!.me).toEqual({
      id: auth.user.id,
      nickname: 'olena',
      email: 'olena@example.com',
    });
  });

  it('повертає null без токена, з підробленим і простроченим токеном', async () => {
    const auth = await registerUser();
    expect((await execute(server, ME)).data!.me).toBeNull();
    expect((await execute(server, ME, undefined, 'not.a.jwt')).data!.me).toBeNull();
    const forged = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(auth.user.id)
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode('another-secret-with-at-least-32-characters'));
    expect((await execute(server, ME, undefined, forged)).data!.me).toBeNull();
    const expired = await signAccessToken(auth.user.id, Math.floor(Date.now() / 1000) - 60);
    expect((await execute(server, ME, undefined, expired)).data!.me).toBeNull();
  });
});

describe('refresh і logout', () => {
  it('ротує токен оновлення: старий перестає діяти', async () => {
    const auth = await registerUser();
    const next = await execute(server, REFRESH, { token: auth.refreshToken });
    expect(next.data!.refreshToken.refreshToken).not.toBe(auth.refreshToken);
    const reuse = await execute(server, REFRESH, { token: auth.refreshToken });
    expect(reuse.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    const again = await execute(server, REFRESH, { token: next.data!.refreshToken.refreshToken });
    expect(again.errors).toBeUndefined();
  });

  it('logout відкликає токен оновлення', async () => {
    const auth = await registerUser();
    await execute(server, `mutation ($t: String!) { logout(refreshToken: $t) }`, {
      t: auth.refreshToken,
    });
    const result = await execute(server, REFRESH, { token: auth.refreshToken });
    expect(result.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('logoutAll відкликає токени з усіх пристроїв і вимагає автентифікації', async () => {
    const auth = await registerUser();
    const second = await execute(server, LOGIN, { email: input.email, password: input.password });
    const anonymous = await execute(server, `mutation { logoutAll }`);
    expect(anonymous.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    await execute(server, `mutation { logoutAll }`, undefined, auth.accessToken);
    for (const token of [auth.refreshToken, second.data!.login.refreshToken as string]) {
      const result = await execute(server, REFRESH, { token });
      expect(result.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    }
  });

  it('тримає не більше п’яти активних токенів оновлення', async () => {
    const auth = await registerUser();
    for (let i = 0; i < 6; i += 1) {
      await execute(server, LOGIN, { email: input.email, password: input.password });
    }
    const stored = await UserModel.findById(auth.user.id).select('+refreshTokens');
    expect(stored?.refreshTokens).toHaveLength(5);
  });
});

describe('updateProfile', () => {
  it('змінює місто та мови лише для автентифікованого користувача', async () => {
    const auth = await registerUser();
    const mutation = `mutation { updateProfile(input: { city: "Львів", languages: ["uk","en"] }) { city languages } }`;
    const anonymous = await execute(server, mutation);
    expect(anonymous.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    const result = await execute(server, mutation, undefined, auth.accessToken);
    expect(result.data!.updateProfile).toEqual({ city: 'Львів', languages: ['uk', 'en'] });
  });

  it('відхиляє невідомі коди мов', async () => {
    const auth = await registerUser();
    const result = await execute(
      server,
      `mutation { updateProfile(input: { languages: ["uk", "klingon"] }) { languages } }`,
      undefined,
      auth.accessToken,
    );
    expect(result.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(result.errors?.[0]?.extensions?.field).toBe('languages');
  });
});
