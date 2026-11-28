import { useMutation, useQuery } from '@apollo/client/react';
import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { describeError } from '@/api/describeError';
import { parseApiError } from '@/api/errors';
import { CreateSessionDocument, GameOptionsDocument } from '@/api/sessions';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  Segmented,
  SelectField,
  Skeleton,
  TextField,
} from '@/components/ui';
import { toLocalInputValue } from '@/lib/format';

type Format = 'ONLINE' | 'OFFLINE';
type Field = 'title' | 'game' | 'city' | 'startsAt' | 'maxPlayers';
type Errors = Partial<Record<Field, string>>;

const TITLE_MIN = 3;
const TITLE_MAX = 100;
const API_FIELDS: Record<string, Field> = {
  title: 'title',
  gameId: 'game',
  city: 'city',
  startsAt: 'startsAt',
  maxPlayers: 'maxPlayers',
};

function defaultStart(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(19, 0, 0, 0);
  return toLocalInputValue(date);
}

export function SessionNewPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useQuery(GameOptionsDocument, {
    fetchPolicy: 'no-cache',
  });
  const [createSession, { loading: saving }] = useMutation(CreateSessionDocument);

  const [title, setTitle] = useState('');
  const [gameId, setGameId] = useState('');
  const [format, setFormat] = useState<Format>(user?.city ? 'OFFLINE' : 'ONLINE');
  const [city, setCity] = useState(user?.city ?? '');
  const [startsAt, setStartsAt] = useState(defaultStart);
  const [maxPlayers, setMaxPlayers] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const games = useMemo(
    () =>
      (data?.games.edges ?? [])
        .map((edge) => edge.node)
        .sort((left, right) => left.title.localeCompare(right.title)),
    [data],
  );
  const selected = games.find((game) => game.id === gameId);

  const gameOptions = useMemo(
    () => [
      { value: '', label: t('sessions.gameChoose') },
      ...games.map((game) => ({ value: game.id, label: game.title })),
    ],
    [games, t],
  );

  const formatOptions = useMemo(
    () => [
      { value: 'OFFLINE' as const, label: t('sessions.formatOffline') },
      { value: 'ONLINE' as const, label: t('sessions.formatOnline') },
    ],
    [t],
  );

  const clear = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  const chooseGame = (id: string) => {
    setGameId(id);
    clear('game');
    clear('maxPlayers');
    const game = games.find((item) => item.id === id);
    if (game) {
      setMaxPlayers(String(game.maxPlayers));
    }
  };

  const validate = (): Errors => {
    const found: Errors = {};
    const trimmed = title.trim();
    if (trimmed.length < TITLE_MIN || trimmed.length > TITLE_MAX) {
      found.title = t('sessions.errors.title', { min: TITLE_MIN, max: TITLE_MAX });
    }
    if (!selected) {
      found.game = t('sessions.errors.game');
    }
    if (format === 'OFFLINE' && city.trim() === '') {
      found.city = t('sessions.errors.city');
    }
    if (!startsAt || new Date(startsAt).getTime() <= Date.now()) {
      found.startsAt = t('sessions.errors.startsAt');
    }
    const players = Number(maxPlayers);
    if (
      selected &&
      (!Number.isInteger(players) || players < selected.minPlayers || players > selected.maxPlayers)
    ) {
      found.maxPlayers = t('sessions.errors.maxPlayers', {
        min: selected.minPlayers,
        max: selected.maxPlayers,
      });
    }
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    try {
      const { data: created } = await createSession({
        variables: {
          input: {
            title: title.trim(),
            gameId,
            format,
            city: format === 'OFFLINE' ? city.trim() : undefined,
            startsAt: new Date(startsAt).toISOString(),
            maxPlayers: Number(maxPlayers),
          },
        },
        update(cache) {
          cache.evict({ fieldName: 'sessions' });
        },
      });
      if (created) {
        toast.success(t('sessions.createdToast'));
        void navigate(`/sessions/${created.createSession.id}`);
      }
    } catch (caught) {
      const parsed = parseApiError(caught);
      const field = parsed.field ? API_FIELDS[parsed.field] : undefined;
      if (parsed.code === 'BAD_USER_INPUT' && field) {
        setErrors({ [field]: parsed.message });
      } else {
        toast.error(describeError(t, caught));
      }
    }
  };

  let body;
  if (loading && !data) {
    body = (
      <>
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </>
    );
  } else if (!data) {
    body = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else {
    body = (
      <form className="profile-form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField
          label={t('sessions.titleLabel')}
          autoComplete="off"
          value={title}
          error={errors.title}
          onChange={(event) => {
            setTitle(event.target.value);
            clear('title');
          }}
        />
        <SelectField
          label={t('sessions.gameLabel')}
          options={gameOptions}
          value={gameId}
          error={errors.game}
          onChange={(event) => chooseGame(event.target.value)}
        />
        <div className="filters-group">
          <span className="filters-caption">{t('sessions.formatLabel')}</span>
          <Segmented
            label={t('sessions.formatLabel')}
            options={formatOptions}
            value={format}
            onChange={(value) => {
              setFormat(value);
              clear('city');
            }}
          />
        </div>
        {format === 'OFFLINE' ? (
          <TextField
            label={t('sessions.cityLabelRequired')}
            autoComplete="off"
            value={city}
            error={errors.city}
            onChange={(event) => {
              setCity(event.target.value);
              clear('city');
            }}
          />
        ) : null}
        <TextField
          type="datetime-local"
          label={t('sessions.startsAtLabel')}
          min={toLocalInputValue(new Date())}
          value={startsAt}
          error={errors.startsAt}
          onChange={(event) => {
            setStartsAt(event.target.value);
            clear('startsAt');
          }}
        />
        <TextField
          type="number"
          inputMode="numeric"
          label={t('sessions.maxPlayersLabel')}
          hint={
            selected
              ? t('sessions.maxPlayersHint', { min: selected.minPlayers, max: selected.maxPlayers })
              : undefined
          }
          min={selected?.minPlayers ?? 2}
          max={selected?.maxPlayers}
          value={maxPlayers}
          error={errors.maxPlayers}
          onChange={(event) => {
            setMaxPlayers(event.target.value);
            clear('maxPlayers');
          }}
        />
        <div className="profile-actions">
          <Button type="submit" disabled={saving}>
            {saving ? t('auth.submitting') : t('sessions.createSubmit')}
          </Button>
          <ButtonLink to={routes.sessions} variant="ghost">
            {t('common.cancel')}
          </ButtonLink>
        </div>
      </form>
    );
  }

  return (
    <section className="page">
      <h1>{t('pages.sessionNew')}</h1>
      <Card className="form-card">{body}</Card>
    </section>
  );
}
