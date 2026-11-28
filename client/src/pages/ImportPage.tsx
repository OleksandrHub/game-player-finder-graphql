import { useMutation, useQuery } from '@apollo/client/react';
import { useMemo, useState, type ChangeEvent, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '@/api/describeError';
import { parseApiError } from '@/api/errors';
import { ImportDataDocument } from '@/api/importData';
import { GameOptionsDocument } from '@/api/sessions';
import { routes } from '@/app/routes';
import { useToast } from '@/components/ToastProvider';
import { Button, ButtonLink, Card, Chip, InterestScale } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { usePreferences } from '@/features/games/usePreferences';
import { parseList, suggestTitle, type ListEntry } from '@/features/import/parseList';
import { Pipeline, type Stage } from '@/features/import/Pipeline';
import { sampleList } from '@/features/import/samples';
import { cx } from '@/lib/cx';

type Status = 'found' | 'missing' | 'needsInterest' | 'duplicate' | 'invalid';

type PreviewRow = {
  row: number;
  input: string;
  title: string;
  type: 'BOARD' | 'VIDEO' | null;
  coverUrl: string | null;
  interest: number | null;
  status: Status;
  message?: string;
  suggestion?: string | null;
};

type Step = 'input' | 'preview' | 'done';

type Totals = { total: number; created: number; updated: number };

const MAX_LENGTH = 1_000_000;
const REFRESHED_FIELDS = [
  'me',
  'similarPlayers',
  'recommendedSessions',
  'popularGames',
  'genrePopularity',
];

function toContent(entries: ReadonlyArray<{ title: string; interest: number | null }>): string {
  return JSON.stringify(
    entries.map((entry) => ({ game: entry.title, interestLevel: entry.interest })),
  );
}

function isReady(row: PreviewRow): boolean {
  return row.status === 'found' && row.interest !== null && row.interest >= 1 && row.interest <= 5;
}

export function ImportPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { levelOf } = usePreferences();
  const { data: catalog } = useQuery(GameOptionsDocument, { fetchPolicy: 'cache-first' });
  const [importData, { loading }] = useMutation(ImportDataDocument);
  const [step, setStep] = useState<Step>('input');
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [inputError, setInputError] = useState<string | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);

  const games = useMemo(() => (catalog?.games.edges ?? []).map((edge) => edge.node), [catalog]);
  const byTitle = useMemo(
    () => new Map(games.map((game) => [game.title.toLowerCase(), game])),
    [games],
  );
  const titles = useMemo(() => games.map((game) => game.title), [games]);

  const ready = rows.filter(isReady);
  const counts = {
    found: rows.filter((row) => row.status === 'found').length,
    missing: rows.filter((row) => row.status === 'missing').length,
    problems: rows.filter((row) => row.status !== 'found' && row.status !== 'missing').length,
  };

  const readFile = async (file: File) => {
    const text = await file.text();
    setContent(text);
    setFileName(file.name);
    setInputError(null);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void readFile(file);
    }
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      void readFile(file);
    }
  };

  const check = async (entries: ListEntry[]) => {
    setInputError(null);
    try {
      const { data } = await importData({
        variables: {
          input: {
            entity: 'PREFERENCES',
            format: 'JSON',
            content: toContent(entries),
            dryRun: true,
          },
        },
      });
      if (!data) {
        return;
      }
      const issuesByRow = new Map<number, { field?: string | null; message: string }[]>();
      for (const issue of data.importData.issues) {
        issuesByRow.set(issue.row, [...(issuesByRow.get(issue.row) ?? []), issue]);
      }
      setRows(
        entries.map((entry, index) => {
          const row = index + 1;
          const issues = issuesByRow.get(row) ?? [];
          const game = byTitle.get(entry.title.toLowerCase());
          const base = {
            row,
            input: entry.title,
            title: game?.title ?? entry.title,
            type: game?.type ?? null,
            coverUrl: game?.coverUrl ?? null,
            interest: entry.interest,
          };
          if (issues.length === 0) {
            return { ...base, status: 'found' as const };
          }
          if (issues.some((issue) => issue.field === 'game' && /не знайдено/.test(issue.message))) {
            return {
              ...base,
              status: 'missing' as const,
              suggestion: suggestTitle(entry.title, titles),
            };
          }
          if (issues.some((issue) => /Дублікат/.test(issue.message))) {
            return { ...base, status: 'duplicate' as const };
          }
          if (issues.every((issue) => issue.field === 'interestLevel') && game) {
            return { ...base, interest: null, status: 'needsInterest' as const };
          }
          return {
            ...base,
            status: 'invalid' as const,
            message: issues.map((issue) => issue.message).join('; '),
          };
        }),
      );
      setStep('preview');
    } catch (error) {
      const parsed = parseApiError(error);
      setInputError(
        parsed.code === 'BAD_USER_INPUT' && parsed.field === 'content'
          ? parsed.message
          : describeError(t, error),
      );
    }
  };

  const startCheck = () => {
    if (content.length > MAX_LENGTH) {
      setInputError(t('import.tooLarge'));
      return;
    }
    let entries: ListEntry[];
    try {
      entries = parseList(content);
    } catch {
      setInputError(t('import.badJson'));
      return;
    }
    if (entries.length === 0) {
      setInputError(t('import.emptyList'));
      return;
    }
    void check(entries);
  };

  const updateRow = (row: number, patch: Partial<PreviewRow>) =>
    setRows((current) =>
      current.map((item) => {
        if (item.row !== row) {
          return item;
        }
        const next = { ...item, ...patch };
        if (next.status === 'needsInterest' && next.interest !== null) {
          next.status = 'found';
        }
        return next;
      }),
    );

  const applySuggestion = (item: PreviewRow) => {
    const game = item.suggestion ? byTitle.get(item.suggestion.toLowerCase()) : undefined;
    if (!game) {
      return;
    }
    updateRow(item.row, {
      title: game.title,
      type: game.type,
      coverUrl: game.coverUrl ?? null,
      status:
        item.interest !== null && item.interest >= 1 && item.interest <= 5
          ? 'found'
          : 'needsInterest',
      suggestion: null,
    });
  };

  const runImport = async () => {
    try {
      const { data } = await importData({
        variables: {
          input: {
            entity: 'PREFERENCES',
            format: 'JSON',
            content: toContent(ready),
            dryRun: false,
          },
        },
        update(cache) {
          REFRESHED_FIELDS.forEach((fieldName) => cache.evict({ fieldName }));
          cache.gc();
        },
      });
      if (data) {
        setTotals({
          total: data.importData.valid,
          created: data.importData.created,
          updated: data.importData.updated,
        });
        setStep('done');
      }
    } catch (error) {
      toast.error(describeError(t, error));
    }
  };

  const restart = () => {
    setStep('input');
    setRows([]);
    setTotals(null);
  };

  const stages: Stage[] =
    step === 'input'
      ? [
          { key: 'extract', state: loading ? 'running' : inputError ? 'error' : 'idle' },
          { key: 'transform', state: loading ? 'running' : 'idle' },
          { key: 'load', state: 'idle' },
        ]
      : step === 'preview'
        ? [
            {
              key: 'extract',
              state: 'done',
              metric: t('import.metrics.read', { count: rows.length }),
            },
            {
              key: 'transform',
              state: counts.found === rows.length ? 'done' : 'warning',
              metric: t('import.metrics.matched', { found: counts.found, total: rows.length }),
            },
            {
              key: 'load',
              state: loading ? 'running' : 'idle',
              metric: t('import.metrics.waiting'),
            },
          ]
        : [
            {
              key: 'extract',
              state: 'done',
              metric: t('import.metrics.read', { count: rows.length }),
            },
            {
              key: 'transform',
              state: 'done',
              metric: t('import.metrics.matched', { found: ready.length, total: rows.length }),
            },
            {
              key: 'load',
              state: 'done',
              metric: t('import.metrics.loaded', {
                created: totals?.created ?? 0,
                updated: totals?.updated ?? 0,
              }),
            },
          ];

  return (
    <section className="page">
      <div>
        <h1>{t('pages.import')}</h1>
        <p className="profile-meta page-sub">{t('import.intro')}</p>
      </div>

      <Pipeline stages={stages} />

      {step === 'input' ? (
        <Card className="import-source">
          <h2 className="block-title">{t('import.sourceTitle')}</h2>
          <p className="import-columns">{t('import.formatHelp')}</p>
          <label className="field">
            {t('import.contentLabel')}
            <textarea
              className="field-input field-textarea"
              spellCheck={false}
              value={content}
              placeholder={sampleList}
              onChange={(event) => {
                setContent(event.target.value);
                setFileName(null);
                setInputError(null);
              }}
            />
          </label>
          <label
            className={cx('dropzone', dragging && 'is-dragging')}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <input
              type="file"
              accept=".txt,.csv,.json,text/plain,text/csv,application/json"
              className="visually-hidden"
              onChange={onFile}
            />
            <strong>{fileName ?? t('import.dropTitle')}</strong>
            <small>{t('import.dropHint')}</small>
          </label>
          {inputError ? (
            <p className="form-error" role="alert">
              {inputError}
            </p>
          ) : null}
          <div className="profile-actions">
            <Button
              variant="ghost"
              onClick={() => {
                setContent(sampleList);
                setFileName(null);
                setInputError(null);
              }}
            >
              {t('import.sample')}
            </Button>
            <span className="actions-spacer" />
            <Button disabled={loading || content.trim() === ''} onClick={startCheck}>
              {loading ? t('import.checking') : t('import.check')}
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 'preview' ? (
        <Card className="import-preview">
          <div className="page-head">
            <h2 className="block-title">{t('import.previewTitle')}</h2>
            <div className="session-tags">
              <Chip>{t('import.countFound', { count: counts.found })}</Chip>
              <Chip>{t('import.countMissing', { count: counts.missing })}</Chip>
              <Chip>{t('import.countProblems', { count: counts.problems })}</Chip>
            </div>
          </div>
          <ul className="preview-list">
            {rows.map((item) => {
              const current =
                item.status === 'found' || item.status === 'needsInterest'
                  ? levelOf(gameId(item))
                  : null;
              return (
                <li key={item.row} className={cx('preview-row', `preview-${item.status}`)}>
                  <span className="preview-index">{item.row}</span>
                  <span className="preview-thumb">
                    {item.type ? (
                      <GameCover title={item.title} type={item.type} src={item.coverUrl} />
                    ) : (
                      <span className="preview-blank" />
                    )}
                  </span>
                  <span className="preview-info">
                    <strong>{item.title}</strong>
                    <small>
                      {item.status === 'found'
                        ? current !== null
                          ? t('import.willUpdate', { from: current, to: item.interest })
                          : t('import.willAdd')
                        : item.status === 'needsInterest'
                          ? t('import.needsInterest')
                          : item.status === 'missing'
                            ? t('import.missing')
                            : item.status === 'duplicate'
                              ? t('import.duplicate')
                              : item.message}
                    </small>
                    {item.status === 'missing' && item.suggestion ? (
                      <button
                        type="button"
                        className="chart-more preview-suggest"
                        onClick={() => applySuggestion(item)}
                      >
                        {t('import.didYouMean', { title: item.suggestion })}
                      </button>
                    ) : null}
                  </span>
                  {item.status === 'found' || item.status === 'needsInterest' ? (
                    <InterestScale
                      size="sm"
                      value={item.interest}
                      onChange={(level) => updateRow(item.row, { interest: level })}
                      label={t('games.interestFor', { title: item.title })}
                    />
                  ) : (
                    <span className="preview-skip">{t('import.skipped')}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="profile-actions">
            <Button variant="ghost" onClick={restart}>
              {t('import.back')}
            </Button>
            <span className="actions-spacer" />
            <Button disabled={loading || ready.length === 0} onClick={() => void runImport()}>
              {loading ? t('auth.submitting') : t('import.add', { count: ready.length })}
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 'done' && totals ? (
        <Card className="import-done">
          <h2 className="block-title">{t('import.doneTitle')}</h2>
          <p className="profile-meta">
            {t('import.doneText', { created: totals.created, updated: totals.updated })}
          </p>
          <div className="profile-actions">
            <ButtonLink to={routes.home}>{t('import.openMap')}</ButtonLink>
            <ButtonLink variant="secondary" to={routes.profile}>
              {t('import.openProfile')}
            </ButtonLink>
            <Button variant="ghost" onClick={restart}>
              {t('import.again')}
            </Button>
          </div>
        </Card>
      ) : null}
    </section>
  );

  function gameId(item: PreviewRow): string {
    return byTitle.get(item.title.toLowerCase())?.id ?? '';
  }
}
