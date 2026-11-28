import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { SessionCardFragment } from '@/gql/graphql';
import { dayLabel, groupByDay } from '@/lib/dates';

type SessionGroupsProps = {
  sessions: ReadonlyArray<SessionCardFragment>;
  render: (session: SessionCardFragment) => ReactNode;
};

export function SessionGroups({ sessions, render }: SessionGroupsProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className="session-groups">
      {groupByDay(sessions).map((group) => (
        <section key={group.key} className="session-group">
          <h2 className="session-group-title">{dayLabel(group.startsAt, i18n.language, t)}</h2>
          <div className="sessions-list">{group.items.map(render)}</div>
        </section>
      ))}
    </div>
  );
}
