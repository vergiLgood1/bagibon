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
    <label className={`flex flex-col gap-1 text-xs text-zinc-500 ${className}`}>
      {label}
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
        className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-100"
      />
    </label>
  );
}
