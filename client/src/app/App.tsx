import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router';
import { routes } from '@/app/routes';
import { RequireAuth } from '@/auth/RequireAuth';
import { Layout } from '@/components/Layout';
import { Page } from '@/components/Page';
import { GamesPage } from '@/pages/GamesPage';
import { LoginPage } from '@/pages/LoginPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { UiKit } from '@/pages/UiKit';

export function App() {
  const { t } = useTranslation();
  return (
    <Routes>
      <Route path={routes.login} element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path={routes.home} element={<Page title={t('pages.home')} />} />
          <Route path={routes.games} element={<GamesPage />} />
          <Route path={routes.sessions} element={<Page title={t('pages.sessions')} />} />
          <Route path={routes.sessionNew} element={<Page title={t('pages.sessionNew')} />} />
          <Route path={routes.session} element={<Page title={t('pages.session')} />} />
          <Route path={routes.player} element={<Page title={t('pages.player')} />} />
          <Route path={routes.analytics} element={<Page title={t('pages.analytics')} />} />
          <Route path={routes.import} element={<Page title={t('pages.import')} />} />
          <Route path={routes.profile} element={<ProfilePage />} />
          <Route path={routes.uiKit} element={<UiKit />} />
        </Route>
      </Route>
    </Routes>
  );
}
