import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { routes } from '@/app/routes';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Layout() {
  const { t } = useTranslation();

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
        <NavLink to={routes.profile} className="profile-link">
          {t('nav.profile')}
        </NavLink>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
