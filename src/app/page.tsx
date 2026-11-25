"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AssignmentBoard } from "@/components/assignment-board";
import { ExtractionPanel } from "@/components/extraction-panel";
import { ParticipantsPanel } from "@/components/participants-panel";
import { ReceiptEditor } from "@/components/receipt-editor";
import { ReceiptUploader } from "@/components/receipt-uploader";
import { SplitSummary } from "@/components/split-summary";
import { ExtractApiError, extractReceipt } from "@/lib/api-client";
import { compressImage, uploadProblem } from "@/lib/compress-image";
import { UPLOAD_PROBLEM_MESSAGES } from "@/lib/messages";
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from "@/lib/persistence";
import { emptyReceipt, receiptFromExtraction } from "@/lib/receipt";
import {
  initialSession,
  sessionReducer,
  sessionView,
  type ExtractionFailure,
} from "@/lib/session";

export default function Home() {
  const [session, dispatch] = useReducer(sessionReducer, initialSession);
  const previewRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastImageRef = useRef<Blob | null>(null);
  const [hasLastImage, setHasLastImage] = useState(false);
  /** Set once the stored session has been read, so we never write over it first. */
  const restoredRef = useRef(false);

  const view = useMemo(() => sessionView(session), [session]);

  useEffect(() => {
    restoredRef.current = true;
    const stored = readStoredSession(Date.now());
    if (stored === null) return;

    dispatch({
      type: "restore",
      receipt: stored.receipt,
      participants: stored.participants,
      assignments: stored.assignments,
    });
  }, []);

  useEffect(() => {
    if (!restoredRef.current) return;
    if (session.status !== "ready") return;
    writeStoredSession(session, Date.now());
  }, [session]);

  const setPreview = useCallback((blob: Blob | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = blob ? URL.createObjectURL(blob) : null;
    return previewRef.current;
  }, []);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  const process = useCallback(
    async (image: Blob) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      // Show the picture as soon as it is picked: compressing a phone photo
      // takes long enough that a blank screen reads as a broken upload.
      // Drop the previous receipt too, so a refresh mid-flow does not bring
      // back a bill the user has already replaced.
      clearStoredSession();
      dispatch({ type: "processing", previewUrl: setPreview(image) ?? "" });

      try {
        const compressed = await compressImage(image);
        if (controller.signal.aborted) return;

        lastImageRef.current = compressed.blob;
        setHasLastImage(true);
        dispatch({ type: "preview", previewUrl: setPreview(compressed.blob) ?? "" });

        const { receipt, warnings } = await extractReceipt(compressed.blob, controller.signal);
        if (controller.signal.aborted) return;

        dispatch({ type: "extracted", receipt: receiptFromExtraction(receipt), warnings });
      } catch (error) {
        if (controller.signal.aborted) return;
        dispatch({ type: "failed", error: toFailure(error) });
      }
    },
    [setPreview],
  );

  const handleFile = useCallback(
    (file: File) => {
      const problem = uploadProblem(file);
      if (problem !== null) {
        dispatch({
          type: "failed",
          error: { code: problem, message: UPLOAD_PROBLEM_MESSAGES[problem] },
        });
        return;
      }
      void process(file);
    },
    [process],
  );

  const handleSample = useCallback(
    async (url: string) => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("sample_unavailable");
        await process(await response.blob());
      } catch {
        dispatch({
          type: "failed",
          error: {
            code: "network",
            message: "Struk contoh tidak bisa dimuat. Unggah foto struk sendiri.",
          },
        });
      }
    },
    [process],
  );

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    lastImageRef.current = null;
    setHasLastImage(false);
    setPreview(null);
    clearStoredSession();
    dispatch({ type: "reset" });
  }, [setPreview]);

  const handleRetry = useCallback(() => {
    if (lastImageRef.current) void process(lastImageRef.current);
  }, [process]);

  const handleManual = useCallback(() => {
    abortRef.current?.abort();
    clearStoredSession();
    dispatch({ type: "extracted", receipt: emptyReceipt(), warnings: [] });
  }, []);

  const busy = session.status === "processing";

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">bagibon</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Bagi bon, bukan pertemanan.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Foto struk, koreksi hasil bacaan AI, lalu bagi pajak dan biaya layanan secara adil.
          Tanpa akun dan tanpa menyimpan gambar.
        </p>
      </header>

      {session.status === "ready" && view ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <aside className="flex flex-col gap-3 lg:sticky lg:top-6 lg:self-start">
            {session.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.previewUrl}
                alt="Pratinjau struk yang diunggah"
                className="w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800"
              />
            ) : null}
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
            >
              Unggah struk lain
            </button>
          </aside>

          <div className="flex flex-col gap-4">
            <ReceiptEditor
              receipt={session.receipt}
              warnings={session.warnings}
              totals={view.totals}
              onItemName={(id, raw) => dispatch({ type: "updateItemName", id, raw })}
              onItemNumber={(id, field, raw) =>
                dispatch({ type: "updateItemNumber", id, field, raw })
              }
              onCost={(field, raw) => dispatch({ type: "updateCost", field, raw })}
              onAddItem={() => dispatch({ type: "addItem" })}
              onRemoveItem={(id) => dispatch({ type: "removeItem", id })}
              onDismissWarning={(warning) => dispatch({ type: "dismissWarning", warning })}
            />

            <ParticipantsPanel
              participants={session.participants}
              assignments={session.assignments}
              onAdd={(name) => dispatch({ type: "addParticipant", name })}
              onRename={(id, raw) => dispatch({ type: "renameParticipant", id, raw })}
              onRemove={(id) => dispatch({ type: "removeParticipant", id })}
            />

            <AssignmentBoard
              items={session.receipt.items}
              participants={session.participants}
              assignments={session.assignments}
              unassignedItemIds={view.split.unassignedItemIds}
              onToggle={(itemId, participantId) =>
                dispatch({ type: "toggleAssignment", itemId, participantId })
              }
              onSetAssignees={(itemId, participantIds) =>
                dispatch({ type: "setItemAssignees", itemId, participantIds })
              }
            />

            <SplitSummary summary={view.summary} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <ReceiptUploader onFile={handleFile} onSample={handleSample} busy={busy} />
          {session.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.previewUrl}
              alt="Pratinjau struk yang diunggah"
              className="w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800"
            />
          ) : null}
          <ExtractionPanel
            status={session.status}
            error={session.error}
            canRetry={hasLastImage}
            onRetry={handleRetry}
            onManual={handleManual}
            onCancel={handleReset}
          />
          <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-500">
            Gambar dikirim ke API Gemini milik Google untuk dibaca, lalu tidak disimpan di server.
            Nama peserta tetap di perangkatmu.
          </p>
        </div>
      )}
    </main>
  );
}

function toFailure(error: unknown): ExtractionFailure {
  if (error instanceof ExtractApiError) {
    return {
      code: error.code,
      message: error.message,
      retryAfterSeconds: error.retryAfterSeconds,
    };
  }
  if (error instanceof Error && error.message === "image_decode_failed") {
    return { code: "invalid_image", message: "Gambar tidak bisa dibuka. Coba file lain." };
  }
  return { code: "unknown", message: "Terjadi kesalahan. Coba lagi." };
}
