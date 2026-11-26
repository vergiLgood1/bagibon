"use client";

import { useState } from "react";

interface MoneyInputProps {
  label: string;
  value: number;
  onRawChange: (raw: string) => void;
  integerOnly?: boolean;
  className?: string;
}

/**
 * Numeric field that keeps the user's raw text while typing and snaps back to
 * the parsed value on blur, so `45.000` is not rewritten mid-edit. The draft is
 * `null` when the user is not typing, which lets the parsed value show through.
 */
export function MoneyInput({
  label,
  value,
  onRawChange,
  integerOnly = false,
  className = "",
}: MoneyInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-nota">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? String(value)}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          const raw = integerOnly ? event.target.value.replace(/\D/g, "") : event.target.value;
          setDraft(raw);
          onRawChange(raw);
        }}
        className="field field-mono"
      />
    </label>
  );
}
