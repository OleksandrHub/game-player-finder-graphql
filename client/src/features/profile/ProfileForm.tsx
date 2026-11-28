import { useMutation } from '@apollo/client/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { UpdateProfileDocument } from '@/api/profile';
import { describeError } from '@/api/describeError';
import { useAuth } from '@/auth/AuthProvider';
import { LanguagesField } from '@/components/LanguagesField';
import { useToast } from '@/components/ToastProvider';
import { Button, Card, TextField } from '@/components/ui';

type ProfileFormProps = {
  user: { nickname: string; email?: string | null; city?: string | null; languages: string[] };
  createdAt: string;
};

type Errors = { nickname?: string; languages?: string };

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 30;

function sameLanguages(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((code) => right.includes(code));
}

export function ProfileForm({ user, createdAt }: ProfileFormProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { updateUser } = useAuth();
  const [updateProfile, { loading }] = useMutation(UpdateProfileDocument);
  const [nickname, setNickname] = useState(user.nickname);
  const [city, setCity] = useState(user.city ?? '');
  const [languages, setLanguages] = useState<string[]>(user.languages);
  const [errors, setErrors] = useState<Errors>({});

  const dirty =
    nickname.trim() !== user.nickname ||
    city.trim() !== (user.city ?? '') ||
    !sameLanguages(languages, user.languages);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = nickname.trim();
    const next: Errors = {};
    if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
      next.nickname = t('auth.errors.nickname');
    }
    if (languages.length === 0) {
      next.languages = t('profile.errors.languages');
    }
    setErrors(next);
    if (next.nickname || next.languages) {
      return;
    }
    try {
      const { data } = await updateProfile({
        variables: { input: { nickname: trimmed, city: city.trim(), languages } },
      });
      if (data) {
        updateUser({
          nickname: data.updateProfile.nickname,
          city: data.updateProfile.city ?? null,
          languages: data.updateProfile.languages,
        });
        toast.success(t('profile.saved'));
      }
    } catch (error) {
      toast.error(describeError(t, error));
    }
  };

  const created = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(
    new Date(createdAt),
  );

  return (
    <Card>
      <h2>{t('profile.dataTitle')}</h2>
      <form className="profile-form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField
          label={t('auth.nickname')}
          hint={t('auth.nicknameHint')}
          autoComplete="off"
          value={nickname}
          error={errors.nickname}
          onChange={(event) => {
            setNickname(event.target.value);
            setErrors((current) => ({ ...current, nickname: undefined }));
          }}
        />
        <TextField label={t('auth.email')} value={user.email ?? ''} readOnly disabled />
        <TextField
          label={t('auth.city')}
          autoComplete="off"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
        <LanguagesField
          value={languages}
          error={errors.languages}
          onChange={(value) => {
            setLanguages(value);
            setErrors((current) => ({ ...current, languages: undefined }));
          }}
        />
        <p className="profile-meta">{t('profile.registered', { date: created })}</p>
        <div className="profile-actions">
          <Button type="submit" disabled={!dirty || loading}>
            {loading ? t('auth.submitting') : t('profile.save')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
