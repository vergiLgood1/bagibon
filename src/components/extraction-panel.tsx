"use client";

import { AlertTriangle, Loader2, PencilLine, RotateCcw, X } from "lucide-react";
import { retryMessage } from "@/lib/messages";
import type { ExtractionFailure, SessionStatus } from "@/lib/session";

interface ExtractionPanelProps {
  status: SessionStatus;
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
        className="nota-sheet nota-ruled p-5"
      >
        <div className="flex items-center gap-3">
          <Loader2 aria-hidden className="h-5 w-5 animate-spin text-nota" />
          <div>
            <p className="font-bold text-ink">Membaca struk...</p>
            <p className="text-sm text-ink/70">Biasanya selesai dalam 5–8 detik.</p>
          </div>
        </div>

        <div className="mt-4 space-y-2" aria-hidden>
          <div className="h-4 w-3/4 animate-pulse bg-rule/40" />
          <div className="h-4 w-1/2 animate-pulse bg-rule/40" />
          <div className="h-4 w-2/3 animate-pulse bg-rule/40" />
        </div>

        <button type="button" onClick={onCancel} className="btn-ghost mt-4">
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
        className="border border-strike bg-strike-soft p-5"
      >
        <div className="flex gap-3">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 text-strike" />
          <div>
            <p className="font-bold text-[#7a1e14]">{error.message}</p>
            {error.retryAfterSeconds ? (
              <p className="mt-1 text-sm text-[#8a3b2f]">
                {retryMessage(error.retryAfterSeconds)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {canRetry ? (
            <button type="button" onClick={onRetry} className="btn-primary">
              <RotateCcw aria-hidden className="h-4 w-4" />
              Coba lagi
            </button>
          ) : null}
          <button type="button" onClick={onManual} className="btn-ghost">
            <PencilLine aria-hidden className="h-4 w-4" />
            Isi manual
          </button>
        </div>
      </section>
    );
  }

  return null;
}
