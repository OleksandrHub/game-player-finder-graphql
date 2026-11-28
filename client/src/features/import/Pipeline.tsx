import { useTranslation } from 'react-i18next';
import { cx } from '@/lib/cx';

export type StageState = 'idle' | 'running' | 'done' | 'warning' | 'error';

export type Stage = {
  key: 'extract' | 'transform' | 'load';
  state: StageState;
  metric?: string;
};

type PipelineProps = { stages: ReadonlyArray<Stage> };

export function Pipeline({ stages }: PipelineProps) {
  const { t } = useTranslation();
  return (
    <ol className="pipeline" aria-label={t('import.pipelineLabel')}>
      {stages.map((stage, index) => (
        <li
          key={stage.key}
          className={cx('stage', `stage-${stage.state}`)}
          style={{ animationDelay: `${index * 160}ms` }}
        >
          <span className="stage-letter" aria-hidden="true">
            {stage.key[0]!.toUpperCase()}
          </span>
          <span className="stage-body">
            <strong>{t(`import.stages.${stage.key}.title`)}</strong>
            <small>{t(`import.stages.${stage.key}.text`)}</small>
            <span className="stage-metric" aria-live="polite">
              {stage.metric ?? t(`import.state.${stage.state}`)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
