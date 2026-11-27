import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { HealthDocument } from '@/api/health';

export function ApiStatus() {
  const { t } = useTranslation();
  const { data, loading, error } = useQuery(HealthDocument);

  if (loading) {
    return <p>{t('kit.apiLoading')}</p>;
  }
  if (error || !data) {
    return <p role="alert">{t('kit.apiError')}</p>;
  }
  return <p>{t('kit.apiOk', { value: data.health })}</p>;
}
