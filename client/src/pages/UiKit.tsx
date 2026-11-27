import { useState } from 'react';
import { Page } from '@/components/Page';
import {
  Button,
  Card,
  Chip,
  InterestScale,
  ProgressBar,
  Segmented,
  TextField,
} from '@/components/ui';
import { accentOptions, useTheme, type ThemeMode } from '@/theme/ThemeProvider';

const modeOptions: ReadonlyArray<{ value: ThemeMode; label: string }> = [
  { value: 'dark', label: 'Темна' },
  { value: 'light', label: 'Світла' },
  { value: 'system', label: 'Системна' },
];

export function UiKit() {
  const { mode, setMode, accent, setAccent } = useTheme();
  const [interest, setInterest] = useState<number | null>(4);
  const [format, setFormat] = useState<'offline' | 'online'>('offline');
  const [languages, setLanguages] = useState(['українська', 'англійська']);

  return (
    <Page title="Набір компонентів">
      <div className="kit">
        <Card>
          <h2>Тема й акцент</h2>
          <div className="kit-row">
            <Segmented label="Тема" options={modeOptions} value={mode} onChange={setMode} />
          </div>
          <div className="kit-row" role="radiogroup" aria-label="Акцент">
            {accentOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={accent === option.value}
                aria-label={option.value}
                className="swatch"
                style={{ background: `linear-gradient(135deg, ${option.from}, ${option.to})` }}
                onClick={() => setAccent(option.value)}
              />
            ))}
          </div>
        </Card>
        <div className="kit-grid">
          <Card>
            <h2>Кнопки</h2>
            <div className="kit-row">
              <Button>Приєднатися</Button>
              <Button variant="secondary">Другорядна</Button>
              <Button variant="ghost">Прозора</Button>
              <Button disabled>Недоступна</Button>
            </div>
          </Card>
          <Card interactive>
            <h2>Картка з підсвіткою</h2>
            <p>Наведіть курсор, межа картки засвітиться кольором акценту.</p>
          </Card>
          <Card>
            <h2>Поля</h2>
            <TextField label="Місто" defaultValue="Тернопіль" hint="Підставлено з профілю" />
            <TextField
              label="Початок"
              defaultValue="01.11.2026"
              error="Дата має бути в майбутньому"
            />
          </Card>
          <Card>
            <h2>Інтерес, прогрес, вибір</h2>
            <InterestScale label="Інтерес до гри" value={interest} onChange={setInterest} />
            <InterestScale label="Інтерес до гри (компактно)" value={2} size="sm" />
            <div className="kit-row">
              <ProgressBar label="Прогрес" value={60} />
            </div>
            <Segmented
              label="Формат"
              value={format}
              onChange={setFormat}
              options={[
                { value: 'offline', label: 'Офлайн' },
                { value: 'online', label: 'Онлайн' },
              ]}
            />
            <div className="kit-row">
              {languages.map((language) => (
                <Chip
                  key={language}
                  onRemove={() => setLanguages(languages.filter((l) => l !== language))}
                >
                  {language}
                </Chip>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
