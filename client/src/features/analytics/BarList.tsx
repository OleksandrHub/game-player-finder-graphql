import type { ReactNode } from 'react';

export type BarRow = {
  id: string;
  label: ReactNode;
  value: number;
  display: string;
  detail: string;
};

type BarListProps = { rows: ReadonlyArray<BarRow>; max?: number };

export function BarList({ rows, max }: BarListProps) {
  const top = max ?? Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.id} className="bar-row" tabIndex={0} aria-label={row.detail}>
          <span className="bar-label">{row.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(row.value / top) * 100}%` }} />
          </span>
          <span className="bar-value">{row.display}</span>
          <span className="chart-tip" role="tooltip">
            {row.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}
