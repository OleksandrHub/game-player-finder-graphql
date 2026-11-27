import type { ApolloServer } from '@apollo/server';
import type { Context } from '../context.js';
import { execute } from '../test/api.js';

export const CONTROL_USER = {
  nickname: 'nazar',
  email: 'nazar@example.com',
  password: 'password123',
  city: 'Тернопіль',
};

export const CONTROL_PREFERENCES: [string, number][] = [
  ['Catan', 5],
  ['Pandemic', 4],
  ['Gloomhaven', 3],
];

export interface SimilarPlayerRow {
  score: number;
  user: { nickname: string };
  sharedGames: { title: string }[];
}

export interface RecommendedSessionRow {
  score: number;
  session: {
    id: string;
    title: string;
    format: string;
    city: string | null;
    game: { title: string };
  };
}

export interface ControlExampleResult {
  similarPlayers: SimilarPlayerRow[];
  recommended: RecommendedSessionRow[];
  joined: { title: string; participantsCount: number; spotsLeft: number; joined: boolean };
  recommendedAfterJoin: RecommendedSessionRow[];
  popularGames: { fans: number; averageInterest: number; game: { title: string } }[];
}

type Log = (title: string, data: unknown) => void;

async function call<T>(
  server: ApolloServer<Context>,
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const result = await execute<T>(server, query, variables, token);
  if (result.errors) {
    throw new Error(result.errors.map((error) => error.message).join('; '));
  }
  return result.data as T;
}

const SIMILAR = `query {
  similarPlayers(limit: 5) { score user { nickname } sharedGames { title } }
}`;

const RECOMMENDED = `query {
  recommendedSessions(limit: 5) {
    score
    session { id title format city game { title } }
  }
}`;

export async function runControlExample(
  server: ApolloServer<Context>,
  log: Log = () => {},
): Promise<ControlExampleResult> {
  const registered = await call<{ register: { accessToken: string; user: object } }>(
    server,
    `mutation ($input: RegisterInput!) {
      register(input: $input) { accessToken user { nickname city } }
    }`,
    { input: CONTROL_USER },
  );
  const token = registered.register.accessToken;
  log('1. Реєстрація нового користувача', registered.register.user);

  const catalog = await call<{ games: { edges: { node: { id: string; title: string } }[] } }>(
    server,
    `query { games(first: 100) { edges { node { id title } } } }`,
  );
  const gameId = new Map(catalog.games.edges.map(({ node }) => [node.title, node.id]));
  for (const [title, interestLevel] of CONTROL_PREFERENCES) {
    await call(
      server,
      `mutation ($gameId: ID!, $level: Int!) {
        setPreference(gameId: $gameId, interestLevel: $level) { interestLevel }
      }`,
      { gameId: gameId.get(title), level: interestLevel },
      token,
    );
  }
  log('2. Вектор інтересів', Object.fromEntries(CONTROL_PREFERENCES));

  const similar = await call<{ similarPlayers: SimilarPlayerRow[] }>(
    server,
    SIMILAR,
    undefined,
    token,
  );
  log('3. Схожі гравці', similar.similarPlayers);

  const recommended = await call<{ recommendedSessions: RecommendedSessionRow[] }>(
    server,
    RECOMMENDED,
    undefined,
    token,
  );
  log('4. Рекомендовані сесії', recommended.recommendedSessions);

  const best = recommended.recommendedSessions[0]!;
  const joined = await call<{ joinSession: ControlExampleResult['joined'] }>(
    server,
    `mutation ($id: ID!) {
      joinSession(id: $id) { title participantsCount spotsLeft joined }
    }`,
    { id: best.session.id },
    token,
  );
  log('5. Приєднання до найкращої сесії', joined.joinSession);

  const after = await call<{ recommendedSessions: RecommendedSessionRow[] }>(
    server,
    RECOMMENDED,
    undefined,
    token,
  );
  log('6. Рекомендації після приєднання', after.recommendedSessions);

  const analytics = await call<{ popularGames: ControlExampleResult['popularGames'] }>(
    server,
    `query { popularGames(limit: 3) { fans averageInterest game { title } } }`,
  );
  log('7. Популярні ігри після нових вподобань', analytics.popularGames);

  return {
    similarPlayers: similar.similarPlayers,
    recommended: recommended.recommendedSessions,
    joined: joined.joinSession,
    recommendedAfterJoin: after.recommendedSessions,
    popularGames: analytics.popularGames,
  };
}
