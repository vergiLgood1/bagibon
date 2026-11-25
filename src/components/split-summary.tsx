"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, MessageCircle } from "lucide-react";
import { formatRupiah } from "@/lib/money";
import { blockedReasonMessage, summaryToText, type Summary } from "@/lib/summary";

interface SplitSummaryProps {
  summary: Summary;
}

/** How long the copied confirmation stays on screen. */
const COPIED_NOTICE_MS = 2_500;

export function SplitSummary({ summary }: SplitSummaryProps) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const timer = useRef<number | null>(null);
  const text = summaryToText(summary);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setManual(false);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), COPIED_NOTICE_MS);
    } catch {
      setManual(true);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <header className="flex items-start gap-2">
        <MessageCircle aria-hidden className="mt-1 h-5 w-5 shrink-0 text-zinc-500" />
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Ringkasan</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Total tiap orang, siap ditempel ke grup chat.
          </p>
        </div>
      </header>

      {!summary.canShare ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40"
        >
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900 dark:text-amber-100">
            <AlertTriangle aria-hidden className="h-4 w-4 shrink-0" />
            {blockedReasonMessage(summary.blockedReason)}
          </p>
          {summary.unassignedNames.length > 0 ? (
            <ul className="mt-2 space-y-1 text-sm text-amber-800 dark:text-amber-300">
              {summary.unassignedNames.map((name, index) => (
                <li key={`${name}-${index}`}>• {name}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {summary.entries.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {summary.entries.map((entry) => (
            <li
              key={entry.participantId}
              className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-50 dark:text-zinc-900"
                  >
                    {entry.initials}
                  </span>
                  <span className="truncate font-medium text-zinc-900 dark:text-zinc-50">
                    {entry.name}
                  </span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {formatRupiah(entry.total)}
                </span>
              </div>

              {entry.lines.length > 0 ? (
                <dl className="mt-2.5 space-y-1 text-xs">
                  {entry.lines.map((line, index) => (
                    <div
                      key={`${line.kind}-${index}`}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <dt className="min-w-0 truncate text-zinc-600 dark:text-zinc-400">
                        {line.label}
                      </dt>
                      <dd className="shrink-0 tabular-nums text-zinc-700 dark:text-zinc-300">
                        {line.negative ? "- " : ""}
                        {formatRupiah(line.amount)}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="mt-4 space-y-2 border-t border-dashed border-zinc-200 pt-4 text-sm dark:border-zinc-800">
        {summary.unassignedNames.length > 0 ? (
          <div className="flex items-center justify-between">
            <dt className="text-amber-700 dark:text-amber-400">Belum dibagi</dt>
            <dd className="tabular-nums text-amber-700 dark:text-amber-400">
              {formatRupiah(summary.unassignedTotal)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between text-base">
          <dt className="font-medium text-zinc-900 dark:text-zinc-50">Total</dt>
          <dd className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {formatRupiah(summary.grandTotal)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          disabled={!summary.canShare}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {copied ? (
            <>
              <Check aria-hidden className="h-4 w-4" />
              Tersalin
            </>
          ) : (
            <>
              <Copy aria-hidden className="h-4 w-4" />
              Salin ringkasan
            </>
          )}
        </button>
        <span role="status" aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
          {copied ? "Ringkasan tersalin ke clipboard." : ""}
        </span>
      </div>

      {manual ? (
        <div className="mt-3">
          <label
            htmlFor="summary-text"
            className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Clipboard diblokir browser. Salin teks berikut secara manual:
          </label>
          <textarea
            id="summary-text"
            readOnly
            rows={10}
            value={text}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 p-3 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>
      ) : null}
    </section>
  );
}
