import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { OfflineBanner } from '@/components/OfflineBanner';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { TabBar } from '@/components/TabBar';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Layout() {
  const { t } = useTranslation();
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  const loginLink = useLoginLink();
  const registerLink = useLoginLink('register');
  const guest = status !== 'authenticated';

  const primary = [
    { to: routes.home, label: guest ? t('nav.home') : t('nav.forMe') },
    { to: routes.games, label: t('nav.games') },
    { to: routes.sessions, label: t('nav.sessions') },
  ];

  const secondary = [{ to: routes.analytics, label: t('nav.analytics') }];

  const signOut = async () => {
    void navigate(routes.home);
    await logout();
  };

  return (
    <div className="shell">
      <OfflineBanner />
      <header className="topbar">
        <NavLink to={routes.home} className="brand">
          GamePlayerFinder
        </NavLink>
        <nav className="nav nav-primary" aria-label={t('nav.primary')}>
          {primary.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === routes.home}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <nav className="nav nav-secondary" aria-label={t('nav.secondary')}>
          {secondary.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-tools">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
        {status === 'loading' ? null : guest ? (
          <div className="header-user">
            <Link className="btn btn-ghost" to={loginLink.to} state={loginLink.state}>
              {t('nav.login')}
            </Link>
            <Link
              className="btn btn-primary register-btn"
              to={registerLink.to}
              state={registerLink.state}
            >
              {t('nav.register')}
            </Link>
          </div>
        ) : (
          <div className="header-user">
            <NavLink to={routes.profile} className="profile-link" aria-label={t('nav.profile')}>
              <span className="avatar">{user?.nickname.slice(0, 2).toUpperCase()}</span>
              <span className="profile-name">{user?.nickname}</span>
            </NavLink>
            <button
              type="button"
              className="btn btn-ghost logout-btn"
              onClick={() => void signOut()}
            >
              {t('nav.logout')}
            </button>
          </div>
        )}
      </header>
      <main className="content">
        {status === 'loading' ? (
          <div className="splash" role="status">
            {t('auth.loading')}
          </div>
        ) : (
          <Suspense fallback={<div className="page-fallback" role="status" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        )}
      </main>
      <TabBar />
    </div>
  );
}
