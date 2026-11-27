import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { HealthDocument } from '@/api/health';
import { describeError } from '@/api/describeError';
import { ErrorState, Skeleton } from '@/components/ui';

export function ApiStatus() {
  const { t } = useTranslation();
  const { data, loading, error, refetch } = useQuery(HealthDocument);

  if (loading) {
    return <Skeleton height={20} width="60%" />;
  }
  if (error || !data) {
    return <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  }
  return <p>{t('kit.apiOk', { value: data.health })}</p>;
}
