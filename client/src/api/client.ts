import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { relayStylePagination } from '@apollo/client/utilities';
import { tokenStore } from '@/auth/tokenStore';

const httpLink = new HttpLink({ uri: import.meta.env.VITE_GRAPHQL_URL ?? '/graphql' });

const authLink = new SetContextLink(({ headers }) => {
  const token = tokenStore.get();
  return { headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) } };
});

export const apolloClient = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          games: relayStylePagination(['filter']),
          sessions: relayStylePagination(['filter']),
        },
      },
    },
  }),
});
