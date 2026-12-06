import { useEffect, useState } from 'react';
import { parseWeightKg, normalizeWeightKg } from '@/lib/weight-input';

export function WeightInput({
  id,
  value,
  onChange,
  className,
  placeholder = '0',
  ariaLabel,
}: {
  id?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  className: string;
  placeholder?: string;
  ariaLabel: string;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));

  useEffect(() => {
    setText(value == null ? '' : String(value));
  }, [value]);

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        if (next === '') {
          onChange(null);
          return;
        }
        const parsed = parseWeightKg(next);
        if (parsed !== null) onChange(parsed);
      }}
      onBlur={() => {
        const parsed = parseWeightKg(text);
        if (text === '') {
          onChange(null);
          return;
        }
        if (parsed === null) {
          setText(value == null ? '' : String(value));
          return;
        }
        const normalized = normalizeWeightKg(parsed);
        setText(String(normalized));
        onChange(normalized);
      }}
      aria-label={ariaLabel}
      placeholder={placeholder}
      className={className}
    />
  );
}
