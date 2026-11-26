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
    <section className="nota-sheet nota-ruled p-5">
      <div className="nota-head">
        <h2 className="nota-title">Unggah struk</h2>
        <span className="nota-meta text-right">
          JPG · PNG · WEBP
          <br />
          maks 10 MB
        </span>
      </div>

      <p className="mt-3 text-sm leading-6 text-ink/70">Foto atau pilih gambar struk.</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="btn-primary cursor-pointer flex-col py-5 text-sm">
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
        <label className="btn-ghost cursor-pointer flex-col py-5 text-sm">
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

      <div className="mt-5 border-t border-dashed border-rule pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-nota">
          Belum punya foto struk?
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_RECEIPTS.map((sample) => (
            <button
              key={sample.url}
              type="button"
              onClick={() => onSample(sample.url)}
              disabled={busy}
              className="btn-ghost"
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
