import { GraphQLError } from 'graphql';
import { Error as MongooseError } from 'mongoose';
import type { Context } from './context.js';
import { RuleViolation } from './models/errors.js';
import type { UserDoc } from './models/index.js';

export function badInput(message: string, field?: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT', field } });
}

export function notFound(what: string): GraphQLError {
  return new GraphQLError(`${what} не знайдено`, { extensions: { code: 'NOT_FOUND' } });
}

export function unauthenticated(message = 'Потрібна автентифікація'): GraphQLError {
  return new GraphQLError(message, { extensions: { code: 'UNAUTHENTICATED' } });
}

export function forbidden(message = 'Недостатньо прав для цієї дії'): GraphQLError {
  return new GraphQLError(message, { extensions: { code: 'FORBIDDEN' } });
}

export function requireUser(context: Context): UserDoc {
  if (!context.user) {
    throw unauthenticated();
  }
  return context.user;
}

export function checkId(id: string, field: string): string {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    throw badInput(`Некоректний ідентифікатор у полі «${field}»`, field);
  }
  return id;
}

export function translateMongoError(error: unknown): unknown {
  if (error instanceof RuleViolation) {
    return badInput(error.message);
  }
  if (error instanceof MongooseError.ValidationError) {
    const message = Object.values(error.errors)
      .map((item) => item.message)
      .join('; ');
    return badInput(message);
  }
  if (typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000) {
    return badInput('Такий запис уже існує');
  }
  return error;
}
