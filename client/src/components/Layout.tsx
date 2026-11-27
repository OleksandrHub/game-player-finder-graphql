import { NavLink, Outlet } from 'react-router';
import { routes } from '@/app/routes';

const primary = [
  { to: routes.home, label: 'Для мене' },
  { to: routes.games, label: 'Ігри' },
  { to: routes.sessions, label: 'Сесії' },
];

const secondary = [
  { to: routes.analytics, label: 'Аналітика' },
  { to: routes.import, label: 'Імпорт' },
];

export function Layout() {
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to={routes.home} className="brand">
          GamePlayerFinder
        </NavLink>
        <nav className="nav nav-primary">
          {primary.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === routes.home}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <nav className="nav nav-secondary">
          {secondary.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <NavLink to={routes.profile} className="profile-link">
          Профіль
        </NavLink>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
