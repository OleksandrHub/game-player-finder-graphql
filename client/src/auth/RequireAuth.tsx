import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';

export function RequireAuth() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="splash" role="status">
        {t('auth.loading')}
      </div>
    );
  }
  if (status === 'anonymous') {
    return <Navigate to={routes.login} replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
