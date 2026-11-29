import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { ProfileDocument } from '@/api/profile';
import { describeError } from '@/api/describeError';
import { AppearanceSettings } from '@/components/AppearanceSettings';
import { Card, ErrorState, Skeleton } from '@/components/ui';
import { PreferenceList } from '@/features/profile/PreferenceList';
import { ProfileForm } from '@/features/profile/ProfileForm';
import { SecurityCard } from '@/features/profile/SecurityCard';

function ProfileSkeleton() {
  return (
    <div className="profile-grid" aria-hidden="true">
      {[0, 1, 2].map((key) => (
        <Card key={key}>
          <Skeleton height={22} width="40%" />
          <Skeleton height={44} />
          <Skeleton height={44} />
        </Card>
      ))}
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { data, loading, error, refetch } = useQuery(ProfileDocument);
  const me = data?.me;

  let content;
  if (!me && loading) {
    content = <ProfileSkeleton />;
  } else if (!me) {
    content = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else {
    content = (
      <div className="profile-grid">
        <div className="profile-column">
          <ProfileForm key={me.id} user={me} createdAt={me.createdAt} />
          <SecurityCard />
        </div>
        <div className="profile-column">
          <Card>
            <h2>{t('profile.appearanceTitle')}</h2>
            <AppearanceSettings />
          </Card>
        </div>
        <div className="profile-wide">
          <PreferenceList items={me.preferences} />
        </div>
      </div>
    );
  }

  return (
    <section className="page">
      <h1>{t('pages.profile')}</h1>
      {content}
    </section>
  );
}
