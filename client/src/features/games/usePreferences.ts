import { useMutation, useQuery } from '@apollo/client/react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MyPreferencesDocument,
  RemovePreferenceDocument,
  SetPreferenceDocument,
} from '@/api/games';
import { describeError } from '@/api/describeError';
import type { SetPreferenceMutation } from '@/gql/graphql';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';

type Preference = { id: string; level: number };

export function usePreferences() {
  const { t } = useTranslation();
  const toast = useToast();
  const { status } = useAuth();
  const { data } = useQuery(MyPreferencesDocument, { skip: status !== 'authenticated' });
  const [setPreference] = useMutation(SetPreferenceDocument);
  const [removePreference] = useMutation(RemovePreferenceDocument);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());

  const byGame = useMemo(() => {
    const map = new Map<string, Preference>();
    for (const item of data?.me?.preferences ?? []) {
      map.set(item.game.id, { id: item.id, level: item.interestLevel });
    }
    return map;
  }, [data]);

  const markPending = useCallback((gameId: string, active: boolean) => {
    setPending((current) => {
      const next = new Set(current);
      if (active) {
        next.add(gameId);
      } else {
        next.delete(gameId);
      }
      return next;
    });
  }, []);

  const choose = useCallback(
    async (gameId: string, level: number) => {
      const existing = byGame.get(gameId);
      markPending(gameId, true);
      try {
        if (existing?.level === level) {
          await removePreference({
            variables: { gameId },
            optimisticResponse: { removePreference: true },
            update(cache) {
              cache.updateQuery({ query: MyPreferencesDocument }, (previous) =>
                previous?.me
                  ? {
                      ...previous,
                      me: {
                        ...previous.me,
                        preferences: previous.me.preferences.filter(
                          (item) => item.game.id !== gameId,
                        ),
                      },
                    }
                  : previous,
              );
              cache.evict({ id: cache.identify({ __typename: 'Preference', id: existing.id }) });
              cache.gc();
            },
          });
          return;
        }
        await setPreference({
          variables: { gameId, interestLevel: level },
          optimisticResponse: {
            setPreference: {
              __typename: 'Preference',
              id: existing?.id ?? `pending:${gameId}`,
              interestLevel: level,
              game: { __typename: 'Game', id: gameId },
            } as SetPreferenceMutation['setPreference'],
          },
          update(cache, result) {
            const saved = result.data?.setPreference;
            if (!saved) {
              return;
            }
            cache.updateQuery({ query: MyPreferencesDocument }, (previous) =>
              previous?.me
                ? {
                    ...previous,
                    me: {
                      ...previous.me,
                      preferences: [
                        ...previous.me.preferences.filter((item) => item.game.id !== gameId),
                        saved,
                      ],
                    },
                  }
                : previous,
            );
          },
        });
      } catch (error) {
        toast.error(`${t('games.preferenceError')}: ${describeError(t, error)}`);
      } finally {
        markPending(gameId, false);
      }
    },
    [byGame, markPending, removePreference, setPreference, t, toast],
  );

  return { levelOf: (gameId: string) => byGame.get(gameId)?.level ?? null, pending, choose };
}
