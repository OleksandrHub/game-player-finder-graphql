import { GraphQLScalarType, Kind } from 'graphql';
import type { Resolvers } from '../generated/graphql.js';

function parseDate(value: unknown): Date {
  const date = typeof value === 'string' ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    throw new TypeError('DateTime має бути рядком у форматі ISO 8601');
  }
  return date;
}

export const scalarResolvers: Resolvers = {
  DateTime: new GraphQLScalarType<Date, string>({
    name: 'DateTime',
    serialize(value) {
      if (value instanceof Date) {
        return value.toISOString();
      }
      throw new TypeError('DateTime має серіалізуватись із Date');
    },
    parseValue: parseDate,
    parseLiteral(ast) {
      if (ast.kind !== Kind.STRING) {
        throw new TypeError('DateTime має бути рядком у форматі ISO 8601');
      }
      return parseDate(ast.value);
    },
  }),
};
