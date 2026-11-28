import { Route, Routes } from 'react-router';
import { routes } from '@/app/routes';
import { RequireAuth } from '@/auth/RequireAuth';
import { Layout } from '@/components/Layout';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { GamePage } from '@/pages/GamePage';
import { GamesPage } from '@/pages/GamesPage';
import { HomePage } from '@/pages/HomePage';
import { ImportPage } from '@/pages/ImportPage';
import { LoginPage } from '@/pages/LoginPage';
import { PlayerPage } from '@/pages/PlayerPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SessionNewPage } from '@/pages/SessionNewPage';
import { SessionPage } from '@/pages/SessionPage';
import { SessionsPage } from '@/pages/SessionsPage';
import { UiKit } from '@/pages/UiKit';

export function App() {
  return (
    <Routes>
      <Route path={routes.login} element={<LoginPage />} />
      <Route element={<Layout />}>
        <Route path={routes.home} element={<HomePage />} />
        <Route path={routes.games} element={<GamesPage />} />
        <Route path={routes.game} element={<GamePage />} />
        <Route path={routes.sessions} element={<SessionsPage />} />
        <Route path={routes.session} element={<SessionPage />} />
        <Route path={routes.player} element={<PlayerPage />} />
        <Route path={routes.analytics} element={<AnalyticsPage />} />
        <Route path={routes.uiKit} element={<UiKit />} />
        <Route element={<RequireAuth />}>
          <Route path={routes.sessionNew} element={<SessionNewPage />} />
          <Route path={routes.import} element={<ImportPage />} />
          <Route path={routes.profile} element={<ProfilePage />} />
        </Route>
      </Route>
    </Routes>
  );
}
