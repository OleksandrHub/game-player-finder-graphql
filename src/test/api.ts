import type { ApolloServer } from '@apollo/server';
import { createContext, type Context } from '../context.js';

export interface GraphQLResult<T = Record<string, any>> {
  data?: T | null;
  errors?: ReadonlyArray<{ message: string; extensions?: Record<string, unknown> }>;
}

export async function execute<T = Record<string, any>>(
  server: ApolloServer<Context>,
  query: string,
  variables?: Record<string, unknown>,
  accessToken?: string,
): Promise<GraphQLResult<T>> {
  const contextValue = await createContext(accessToken ? `Bearer ${accessToken}` : undefined);
  const response = await server.executeOperation({ query, variables }, { contextValue });
  if (response.body.kind !== 'single') {
    throw new Error('Очікувалась одноразова відповідь');
  }
  return response.body.singleResult as GraphQLResult<T>;
}
