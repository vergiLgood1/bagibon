"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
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
    <section className="nota-sheet p-4">
      <div className="nota-head">
        <h2 className="nota-title">Ringkasan</h2>
        <span className={`stamp ${summary.canShare ? "text-nota" : "text-strike"}`}>
          {summary.canShare ? "Lengkap" : "Tertunda"}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink/70">
        Total tiap orang, siap ditempel ke grup chat.
      </p>

      {!summary.canShare ? (
        <div role="status" className="mt-4 border border-strike bg-strike-soft p-3">
          <p className="flex items-center gap-2 text-sm font-bold text-[#7a1e14]">
            <AlertTriangle aria-hidden className="h-4 w-4 shrink-0" />
            {blockedReasonMessage(summary.blockedReason)}
          </p>
          {summary.unassignedNames.length > 0 ? (
            <ul className="mt-2 space-y-1 font-mono text-xs text-[#8a3b2f]">
              {summary.unassignedNames.map((name, index) => (
                <li key={`${name}-${index}`}>• {name}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {summary.entries.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {summary.entries.map((entry, index) => (
            <li key={entry.participantId} className="carbon-slip p-3 pl-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-carbon">
                    Salinan {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-bold uppercase tracking-[0.06em] text-ink">
                    {entry.name}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink/70">
                    Bagian
                  </span>
                  <span className="block font-mono text-2xl font-semibold tabular-nums text-carbon">
                    {formatRupiah(entry.total)}
                  </span>
                </div>
              </div>

              {entry.lines.length > 0 ? (
                <dl className="mt-2 space-y-1 border-t border-dashed border-carbon/25 pt-2 font-mono text-[11px]">
                  {entry.lines.map((line, lineIndex) => (
                    <div
                      key={`${line.kind}-${lineIndex}`}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <dt className="min-w-0 truncate text-carbon/80">{line.label}</dt>
                      <dd className="shrink-0 tabular-nums text-carbon">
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

      <dl className="mt-4 space-y-2 border-t-2 border-ink pt-3 text-sm">
        {summary.unassignedNames.length > 0 ? (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-bold text-strike">Belum dibagi</dt>
            <dd className="font-mono tabular-nums text-strike">
              {formatRupiah(summary.unassignedTotal)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-sm font-bold uppercase tracking-[0.14em] text-nota">Total</dt>
          <dd className="font-mono text-2xl font-semibold tabular-nums text-carbon">
            {formatRupiah(summary.grandTotal)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          disabled={!summary.canShare}
          className="btn-primary"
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
        <span role="status" aria-live="polite" className="text-sm text-ink/70">
          {copied ? "Ringkasan tersalin ke clipboard." : ""}
        </span>
      </div>

      {manual ? (
        <div className="mt-3">
          <label htmlFor="summary-text" className="text-xs font-medium text-ink/70">
            Clipboard diblokir browser. Salin teks berikut secara manual:
          </label>
          <textarea
            id="summary-text"
            readOnly
            rows={10}
            value={text}
            onFocus={(event) => event.currentTarget.select()}
            className="field mt-1 font-mono text-xs"
          />
        </div>
      ) : null}
    </section>
  );
}
