import { useEffect, useRef, useState } from "react";
import { formatPlain, parseAmount } from "../lib/format";

type AmountFieldProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  compact?: boolean;
};

export function AmountField({ label, value, onChange, suffix, compact = false }: AmountFieldProps) {
  const [text, setText] = useState(() => formatPlain(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(formatPlain(value));
  }, [value]);

  const control = (
    <span className={compact ? "field-control compact-amount" : "field-control"}>
      <input
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        value={text}
        onFocus={(event) => {
          focused.current = true;
          setText(Number.isFinite(value) ? String(value) : "0");
          requestAnimationFrame(() => event.target.select());
        }}
        onBlur={() => {
          focused.current = false;
          const parsed = parseAmount(text);
          const next = parsed ?? 0;
          onChange(next);
          setText(formatPlain(next));
        }}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          const parsed = parseAmount(next);
          if (parsed != null) onChange(parsed);
        }}
      />
      {suffix ? <em>{suffix}</em> : null}
    </span>
  );

  if (compact) return control;

  return (
    <label className="field">
      <span>{label}</span>
      {control}
    </label>
  );
}
