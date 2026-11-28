import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router';
import { routes } from '@/app/routes';
import { RequireAuth } from '@/auth/RequireAuth';
import { Layout } from '@/components/Layout';
import { Page } from '@/components/Page';
import { GamesPage } from '@/pages/GamesPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { PlayerPage } from '@/pages/PlayerPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SessionNewPage } from '@/pages/SessionNewPage';
import { SessionPage } from '@/pages/SessionPage';
import { SessionsPage } from '@/pages/SessionsPage';
import { UiKit } from '@/pages/UiKit';

export function App() {
  const { t } = useTranslation();
  return (
    <Routes>
      <Route path={routes.login} element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path={routes.home} element={<HomePage />} />
          <Route path={routes.games} element={<GamesPage />} />
          <Route path={routes.sessions} element={<SessionsPage />} />
          <Route path={routes.sessionNew} element={<SessionNewPage />} />
          <Route path={routes.session} element={<SessionPage />} />
          <Route path={routes.player} element={<PlayerPage />} />
          <Route path={routes.analytics} element={<Page title={t('pages.analytics')} />} />
          <Route path={routes.import} element={<Page title={t('pages.import')} />} />
          <Route path={routes.profile} element={<ProfilePage />} />
          <Route path={routes.uiKit} element={<UiKit />} />
        </Route>
      </Route>
    </Routes>
  );
}
