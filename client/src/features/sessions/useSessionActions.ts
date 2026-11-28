import { useMutation } from '@apollo/client/react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CancelSessionDocument, JoinSessionDocument, LeaveSessionDocument } from '@/api/sessions';
import { describeError } from '@/api/describeError';
import { useToast } from '@/components/ToastProvider';

type SuccessKey = 'sessions.joinedToast' | 'sessions.leftToast' | 'sessions.cancelledToast';

export function useSessionActions() {
  const { t } = useTranslation();
  const toast = useToast();
  const [joinMutation] = useMutation(JoinSessionDocument);
  const [leaveMutation] = useMutation(LeaveSessionDocument);
  const [cancelMutation] = useMutation(CancelSessionDocument);
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = useCallback(
    async (id: string, action: () => Promise<unknown>, successKey: SuccessKey) => {
      setBusyId(id);
      try {
        await action();
        toast.success(t(successKey));
        return true;
      } catch (error) {
        toast.error(describeError(t, error));
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [t, toast],
  );

  const join = useCallback(
    (id: string) => run(id, () => joinMutation({ variables: { id } }), 'sessions.joinedToast'),
    [joinMutation, run],
  );

  const leave = useCallback(
    (id: string) => run(id, () => leaveMutation({ variables: { id } }), 'sessions.leftToast'),
    [leaveMutation, run],
  );

  const cancel = useCallback(
    (id: string) =>
      run(
        id,
        () =>
          cancelMutation({
            variables: { id },
            update(cache) {
              cache.evict({ id: cache.identify({ __typename: 'GameSession', id }) });
              cache.evict({ fieldName: 'sessions' });
              cache.gc();
            },
          }),
        'sessions.cancelledToast',
      ),
    [cancelMutation, run],
  );

  return { join, leave, cancel, busyId };
}
