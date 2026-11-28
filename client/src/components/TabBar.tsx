import type { ComponentType, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import {
  CalendarIcon,
  ChartIcon,
  GamesIcon,
  HomeIcon,
  LoginIcon,
  OrbitIcon,
  UserIcon,
} from '@/components/icons';

type Tab = {
  to: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  state?: unknown;
  end?: boolean;
};

export function TabBar() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const loginLink = useLoginLink();
  const guest = status !== 'authenticated';

  const tabs: Tab[] = [
    guest
      ? { to: routes.home, label: t('nav.home'), Icon: HomeIcon, end: true }
      : { to: routes.home, label: t('nav.forMe'), Icon: OrbitIcon, end: true },
    { to: routes.games, label: t('nav.games'), Icon: GamesIcon },
    { to: routes.sessions, label: t('nav.sessions'), Icon: CalendarIcon },
    { to: routes.analytics, label: t('nav.analytics'), Icon: ChartIcon },
    guest
      ? { to: loginLink.to, label: t('nav.login'), Icon: LoginIcon, state: loginLink.state }
      : { to: routes.profile, label: t('nav.profile'), Icon: UserIcon },
  ];

  return (
    <nav className="tabbar" aria-label={t('nav.primary')}>
      {tabs.map(({ to, label, Icon, state, end }) => (
        <NavLink key={label} to={to} state={state} end={end} className="tab">
          <span className="tab-icon">
            <Icon />
          </span>
          <span className="tab-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
