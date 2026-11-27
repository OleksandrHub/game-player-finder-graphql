import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { OfflineBanner } from '@/components/OfflineBanner';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  const primary = [
    { to: routes.home, label: t('nav.forMe') },
    { to: routes.games, label: t('nav.games') },
    { to: routes.sessions, label: t('nav.sessions') },
  ];

  const secondary = [
    { to: routes.analytics, label: t('nav.analytics') },
    { to: routes.import, label: t('nav.import') },
  ];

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
        <div className="header-user">
          <NavLink to={routes.profile} className="profile-link" aria-label={t('nav.profile')}>
            <span className="avatar">{user?.nickname.slice(0, 2).toUpperCase()}</span>
            {user?.nickname}
          </NavLink>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            {t('nav.logout')}
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
