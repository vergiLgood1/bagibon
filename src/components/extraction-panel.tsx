"use client";

import { AlertTriangle, Loader2, PencilLine, RotateCcw, X } from "lucide-react";
import { retryMessage } from "@/lib/messages";
import type { ExtractionFailure } from "@/lib/session";

interface ExtractionPanelProps {
  status: "idle" | "processing" | "error";
  error: ExtractionFailure | null;
  canRetry: boolean;
  onRetry: () => void;
  onManual: () => void;
  onCancel: () => void;
}

export function ExtractionPanel({
  status,
  error,
  canRetry,
  onRetry,
  onManual,
  onCancel,
}: ExtractionPanelProps) {
  if (status === "processing") {
    return (
      <section
        role="status"
        aria-live="polite"
        className="w-full rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div className="flex items-center gap-3">
          <Loader2 aria-hidden className="h-5 w-5 animate-spin text-zinc-900 dark:text-zinc-100" />
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-50">Membaca struk…</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Biasanya selesai dalam 5–8 detik.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2" aria-hidden>
          <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
        >
          <X aria-hidden className="h-4 w-4" />
          Batalkan
        </button>
      </section>
    );
  }

  if (status === "error" && error) {
    return (
      <section
        role="alert"
        className="w-full rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/40"
      >
        <div className="flex gap-3">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium text-amber-900 dark:text-amber-100">{error.message}</p>
            {error.retryAfterSeconds ? (
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                {retryMessage(error.retryAfterSeconds)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {canRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <RotateCcw aria-hidden className="h-4 w-4" />
              Coba lagi
            </button>
          ) : null}
          <button
            type="button"
            onClick={onManual}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-white dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            <PencilLine aria-hidden className="h-4 w-4" />
            Isi manual
          </button>
        </div>
      </section>
    );
  }

  return null;
}
