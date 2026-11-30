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
  user: { nickname: string; city: string | null };
  similarPlayers: SimilarPlayerRow[];
  recommended: RecommendedSessionRow[];
  joined: { title: string; participantsCount: number; spotsLeft: number; joined: boolean };
  recommendedAfterJoin: RecommendedSessionRow[];
  popularGames: { fans: number; averageInterest: number; game: { title: string } }[];
}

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
): Promise<ControlExampleResult> {
  const registered = await call<{
    register: { accessToken: string; user: ControlExampleResult['user'] };
  }>(
    server,
    `mutation ($input: RegisterInput!) {
      register(input: $input) { accessToken user { nickname city } }
    }`,
    { input: CONTROL_USER },
  );
  const token = registered.register.accessToken;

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

  const similar = await call<{ similarPlayers: SimilarPlayerRow[] }>(
    server,
    SIMILAR,
    undefined,
    token,
  );

  const recommended = await call<{ recommendedSessions: RecommendedSessionRow[] }>(
    server,
    RECOMMENDED,
    undefined,
    token,
  );

  const best = recommended.recommendedSessions[0]!;
  const joined = await call<{ joinSession: ControlExampleResult['joined'] }>(
    server,
    `mutation ($id: ID!) {
      joinSession(id: $id) { title participantsCount spotsLeft joined }
    }`,
    { id: best.session.id },
    token,
  );

  const after = await call<{ recommendedSessions: RecommendedSessionRow[] }>(
    server,
    RECOMMENDED,
    undefined,
    token,
  );

  const analytics = await call<{ popularGames: ControlExampleResult['popularGames'] }>(
    server,
    `query { popularGames(limit: 3) { fans averageInterest game { title } } }`,
  );

  return {
    user: registered.register.user,
    similarPlayers: similar.similarPlayers,
    recommended: recommended.recommendedSessions,
    joined: joined.joinSession,
    recommendedAfterJoin: after.recommendedSessions,
    popularGames: analytics.popularGames,
  };
}

export function formatControlExample(result: ControlExampleResult): string[] {
  const sessions = (rows: RecommendedSessionRow[]) =>
    rows.map((row) => `   ${row.session.title} ${row.score}`);
  return [
    `1. Реєстрація: ${result.user.nickname}, ${result.user.city}`,
    `2. Вектор інтересів: ${CONTROL_PREFERENCES.map(([title, level]) => `${title} ${level}`).join(', ')}`,
    '3. Схожі гравці:',
    ...result.similarPlayers.map((row) => `   ${row.user.nickname} ${row.score}`),
    '4. Рекомендовані сесії:',
    ...sessions(result.recommended),
    `5. Приєднання: ${result.joined.title}, учасників ${result.joined.participantsCount}, вільних місць ${result.joined.spotsLeft}`,
    '6. Рекомендації після приєднання:',
    ...sessions(result.recommendedAfterJoin),
    '7. Популярні ігри (шанувальники, середній інтерес):',
    ...result.popularGames.map(
      (row) => `   ${row.game.title} ${row.fans} (${row.averageInterest})`,
    ),
  ];
}
