import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { routes } from '@/app/routes';
import { RequireAuth } from '@/auth/RequireAuth';
import { Layout } from '@/components/Layout';

const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })),
);
const GamePage = lazy(() =>
  import('@/pages/GamePage').then((module) => ({ default: module.GamePage })),
);
const GamesPage = lazy(() =>
  import('@/pages/GamesPage').then((module) => ({ default: module.GamesPage })),
);
const HomePage = lazy(() =>
  import('@/pages/HomePage').then((module) => ({ default: module.HomePage })),
);
const ImportPage = lazy(() =>
  import('@/pages/ImportPage').then((module) => ({ default: module.ImportPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const PlayerPage = lazy(() =>
  import('@/pages/PlayerPage').then((module) => ({ default: module.PlayerPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((module) => ({ default: module.ProfilePage })),
);
const SessionNewPage = lazy(() =>
  import('@/pages/SessionNewPage').then((module) => ({ default: module.SessionNewPage })),
);
const SessionPage = lazy(() =>
  import('@/pages/SessionPage').then((module) => ({ default: module.SessionPage })),
);
const SessionsPage = lazy(() =>
  import('@/pages/SessionsPage').then((module) => ({ default: module.SessionsPage })),
);
const UiKit = lazy(() => import('@/pages/UiKit').then((module) => ({ default: module.UiKit })));

function PageFallback() {
  return <div className="page-fallback" role="status" aria-busy="true" />;
}

export function App() {
  return (
    <Routes>
      <Route
        path={routes.login}
        element={
          <Suspense fallback={<PageFallback />}>
            <LoginPage />
          </Suspense>
        }
      />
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
