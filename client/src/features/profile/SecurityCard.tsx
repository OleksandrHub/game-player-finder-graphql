import { useState } from 'react';
import { useNavigate } from 'react-router';
import { routes } from '@/app/routes';
import { useTranslation } from 'react-i18next';
import { describeError } from '@/api/describeError';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { Button, Card } from '@/components/ui';

export function SecurityCard() {
  const { t } = useTranslation();
  const toast = useToast();
  const { logout, logoutEverywhere } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await logoutEverywhere();
      void navigate(routes.home);
    } catch (error) {
      toast.error(describeError(t, error));
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <Card>
      <h2>{t('profile.securityTitle')}</h2>
      <p className="profile-meta">{t('profile.logoutAllText')}</p>
      {confirming ? (
        <div className="profile-actions" role="alert">
          <Button variant="secondary" onClick={() => void run()} disabled={busy}>
            {t('profile.logoutAllConfirm')}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
            {t('common.cancel')}
          </Button>
        </div>
      ) : (
        <div className="profile-actions">
          <Button
            variant="secondary"
            onClick={() => {
              void navigate(routes.home);
              void logout();
            }}
          >
            {t('nav.logout')}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            {t('profile.logoutAll')}
          </Button>
        </div>
      )}
    </Card>
  );
}
