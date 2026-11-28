import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { SetContextLink } from '@apollo/client/link/context';
import { relayStylePagination } from '@apollo/client/utilities';
import { from, switchMap, throwError } from 'rxjs';
import { GRAPHQL_URL } from '@/api/config';
import { isUnauthenticated } from '@/api/errors';
import { refreshSession } from '@/auth/refresh';
import { tokenStore } from '@/auth/tokenStore';

const authOperations = new Set(['Login', 'Register', 'Logout', 'RefreshToken']);

const refreshLink = new ErrorLink(({ error, operation, forward }) => {
  const skip =
    !isUnauthenticated(error) ||
    authOperations.has(operation.operationName ?? '') ||
    operation.getContext()['retried'] === true;
  if (skip) {
    return;
  }
  return from(refreshSession()).pipe(
    switchMap((result) => {
      if (!result.ok) {
        return throwError(() => error);
      }
      operation.setContext({ retried: true });
      return forward(operation);
    }),
  );
});

const authLink = new SetContextLink(({ headers }) => {
  const token = tokenStore.get();
  return { headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) } };
});

const httpLink = new HttpLink({ uri: GRAPHQL_URL });

export const apolloClient = new ApolloClient({
  link: refreshLink.concat(authLink).concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      GameSession: { fields: { participants: { merge: false } } },
      Game: { fields: { reviews: { merge: false }, genres: { merge: false } } },
      User: {
        fields: {
          preferences: { merge: false },
          joinedSessions: { merge: false },
          organizedSessions: { merge: false },
          reviews: { merge: false },
        },
      },
      Query: {
        fields: {
          games: relayStylePagination(['filter']),
          sessions: relayStylePagination(['filter']),
        },
      },
    },
  }),
});
