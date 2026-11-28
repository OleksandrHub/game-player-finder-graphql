import { useId } from 'react';

type RangeFieldProps = {
  label: string;
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  display: string;
  fromLabel: string;
  toLabel: string;
};

export function RangeField({
  label,
  min,
  max,
  value,
  onChange,
  display,
  fromLabel,
  toLabel,
}: RangeFieldProps) {
  const id = useId();
  const [from, to] = value;
  const percent = (number: number) => ((number - min) / (max - min)) * 100;

  return (
    <div className="field range" role="group" aria-labelledby={`${id}-label`}>
      <span className="range-head">
        <span id={`${id}-label`}>{label}</span>
        <output className="range-output" aria-live="polite">
          {display}
        </output>
      </span>
      <span className="range-control">
        <span className="range-track" aria-hidden="true" />
        <span
          className="range-fill"
          aria-hidden="true"
          style={{ left: `${percent(from)}%`, right: `${100 - percent(to)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={from}
          aria-label={fromLabel}
          onChange={(event) => onChange([Math.min(Number(event.target.value), to), to])}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={to}
          aria-label={toLabel}
          onChange={(event) => onChange([from, Math.max(Number(event.target.value), from)])}
        />
      </span>
    </div>
  );
}
