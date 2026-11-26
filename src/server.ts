import { readFileSync } from 'node:fs';
import { ApolloServer } from '@apollo/server';
import type { Context } from './context.js';
import { resolvers } from './resolvers/index.js';

const typeDefs = readFileSync(new URL('./schema.graphql', import.meta.url), 'utf8');

export function createServer(): ApolloServer<Context> {
  return new ApolloServer<Context>({ typeDefs, resolvers });
}
