"use client";

import { Camera, Images, Sparkles } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/compress-image";

interface ReceiptUploaderProps {
  onFile: (file: File) => void;
  onSample: (url: string) => void;
  busy: boolean;
}

export const SAMPLE_RECEIPTS = [
  { url: "/samples/resto.svg", label: "Struk restoran" },
  { url: "/samples/minimarket.svg", label: "Struk minimarket" },
] as const;

const ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");

export function ReceiptUploader({ onFile, onSample, busy }: ReceiptUploaderProps) {
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  }

  return (
    <section className="w-full rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Unggah struk</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Foto atau pilih gambar struk. Format JPG, PNG, atau WEBP maksimal 10 MB.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl bg-zinc-900 px-4 py-5 text-center text-sm font-medium text-white transition hover:bg-zinc-700">
          <Camera aria-hidden className="h-5 w-5" />
          Ambil foto
          <input
            type="file"
            accept={ACCEPT}
            capture="environment"
            className="sr-only"
            onChange={handleChange}
            disabled={busy}
          />
        </label>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-zinc-300 px-4 py-5 text-center text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900">
          <Images aria-hidden className="h-5 w-5" />
          Pilih dari galeri
          <input
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={handleChange}
            disabled={busy}
          />
        </label>
      </div>

      <div className="mt-5 border-t border-dashed border-zinc-200 pt-4 dark:border-zinc-800">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Belum punya foto struk?
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_RECEIPTS.map((sample) => (
            <button
              key={sample.url}
              type="button"
              onClick={() => onSample(sample.url)}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
            >
              <Sparkles aria-hidden className="h-4 w-4" />
              {sample.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
