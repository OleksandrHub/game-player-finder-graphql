import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  if (online) {
    return null;
  }
  return (
    <div className="offline-banner" role="status">
      {t('errors.offline')}
    </div>
  );
}
