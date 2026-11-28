import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiStatus } from '@/components/ApiStatus';
import { AppearanceSettings } from '@/components/AppearanceSettings';
import { useToast } from '@/components/ToastProvider';
import { Page } from '@/components/Page';
import {
  Button,
  Card,
  Chip,
  ErrorState,
  InterestScale,
  ProgressBar,
  Segmented,
  Skeleton,
  TextField,
} from '@/components/ui';

type Format = 'offline' | 'online';
type LanguageKey = 'langUk' | 'langEn';

export function UiKit() {
  const { t } = useTranslation();
  const toast = useToast();
  const [interest, setInterest] = useState<number | null>(4);
  const [format, setFormat] = useState<Format>('offline');
  const [languages, setLanguages] = useState<LanguageKey[]>(['langUk', 'langEn']);

  const formatOptions: ReadonlyArray<{ value: Format; label: string }> = [
    { value: 'offline', label: t('kit.offline') },
    { value: 'online', label: t('kit.online') },
  ];

  return (
    <Page title={t('pages.uiKit')}>
      <div className="kit">
        <Card>
          <h2>{t('kit.themeAccent')}</h2>
          <AppearanceSettings />
        </Card>
        <Card>
          <h2>{t('kit.api')}</h2>
          <ApiStatus />
        </Card>
        <Card>
          <h2>{t('kit.feedback')}</h2>
          <div className="kit-row">
            <Button variant="secondary" onClick={() => toast.success(t('kit.toastSuccessText'))}>
              {t('kit.toastSuccess')}
            </Button>
            <Button variant="secondary" onClick={() => toast.error(t('kit.toastErrorText'))}>
              {t('kit.toastError')}
            </Button>
            <Button variant="secondary" onClick={() => toast.info(t('kit.toastInfoText'))}>
              {t('kit.toastInfo')}
            </Button>
          </div>
          <div className="kit-row">
            <Skeleton width={44} height={44} circle />
            <Skeleton width={220} height={18} />
            <Skeleton width={120} height={18} />
          </div>
          <ErrorState
            message={t('kit.errorStateText')}
            onRetry={() => toast.info(t('kit.toastInfoText'))}
          />
        </Card>
        <div className="kit-grid">
          <Card>
            <h2>{t('kit.buttons')}</h2>
            <div className="kit-row">
              <Button>{t('kit.join')}</Button>
              <Button variant="secondary">{t('kit.secondary')}</Button>
              <Button variant="ghost">{t('kit.ghost')}</Button>
              <Button disabled>{t('kit.disabled')}</Button>
            </div>
          </Card>
          <Card interactive>
            <h2>{t('kit.hoverCard')}</h2>
            <p>{t('kit.hoverText')}</p>
          </Card>
          <Card>
            <h2>{t('kit.fields')}</h2>
            <TextField
              label={t('kit.city')}
              defaultValue={t('kit.cityValue')}
              hint={t('kit.cityHint')}
            />
            <TextField
              label={t('kit.start')}
              defaultValue="01.11.2026"
              error={t('kit.startError')}
            />
          </Card>
          <Card>
            <h2>{t('kit.interestBlock')}</h2>
            <InterestScale label={t('kit.interest')} value={interest} onChange={setInterest} />
            <InterestScale label={t('kit.interestCompact')} value={2} size="sm" />
            <div className="kit-row">
              <ProgressBar label={t('kit.progress')} value={60} />
            </div>
            <Segmented
              label={t('kit.format')}
              value={format}
              onChange={setFormat}
              options={formatOptions}
            />
            <div className="kit-row">
              {languages.map((key) => (
                <Chip key={key} onRemove={() => setLanguages(languages.filter((k) => k !== key))}>
                  {t(`kit.${key}`)}
                </Chip>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
