"use client";

import { Info, Plus, Trash2, X } from "lucide-react";
import { MoneyInput } from "@/components/money-input";
import type { ExtractionWarning } from "@/lib/extraction";
import { WARNING_LABELS } from "@/lib/messages";
import { formatRupiah } from "@/lib/money";
import type { SessionTotals } from "@/lib/session";
import type { Receipt } from "@/lib/types";

interface ReceiptEditorProps {
  receipt: Receipt;
  warnings: ExtractionWarning[];
  totals: SessionTotals;
  onItemName: (id: string, raw: string) => void;
  onItemNumber: (id: string, field: "qty" | "unitPrice" | "totalPrice", raw: string) => void;
  onCost: (field: "tax" | "serviceCharge" | "discount", raw: string) => void;
  onAddItem: () => void;
  onRemoveItem: (id: string) => void;
  onDismissWarning: (warning: ExtractionWarning) => void;
}

export function ReceiptEditor({
  receipt,
  warnings,
  totals,
  onItemName,
  onItemNumber,
  onCost,
  onAddItem,
  onRemoveItem,
  onDismissWarning,
}: ReceiptEditorProps) {
  return (
    <div className="flex w-full flex-col gap-4">
      {warnings.length > 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="border border-pending bg-pending-soft p-4"
        >
          <ul className="space-y-2 text-sm text-[#5c4800]">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2">
                <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="flex-1">{WARNING_LABELS[warning]}</span>
                <button
                  type="button"
                  onClick={() => onDismissWarning(warning)}
                  aria-label={`Tutup peringatan: ${WARNING_LABELS[warning]}`}
                  className="p-1 text-pending hover:bg-pending-soft"
                >
                  <X aria-hidden className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="nota-sheet p-4">
        <div className="nota-head">
          <div>
            <h2 className="nota-title">Item struk</h2>
            <p className="nota-meta mt-1">
              {receipt.merchant ?? "Tanpa nama merchant"} · {receipt.items.length} item
            </p>
          </div>
          <button type="button" onClick={onAddItem} className="btn-ghost">
            <Plus aria-hidden className="h-4 w-4" />
            Tambah item
          </button>
        </div>

        {receipt.items.length === 0 ? (
          <p className="mt-4 text-sm text-ink/70">Belum ada item. Tambahkan item dari struk.</p>
        ) : (
          <ul className="mt-1">
            {receipt.items.map((item) => (
              <li key={item.id} className="border-b border-dashed border-rule py-3">
                <div className="flex items-end gap-3">
                  <label className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-nota">
                      Nama item
                    </span>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(event) => onItemName(item.id, event.target.value)}
                      placeholder="Nama item"
                      className="field"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Hapus ${item.name || "item"}`}
                    className="border border-rule p-2.5 text-strike transition hover:bg-strike-soft"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  <MoneyInput
                    label="Qty"
                    value={item.qty}
                    integerOnly
                    onRawChange={(raw) => onItemNumber(item.id, "qty", raw)}
                  />
                  <MoneyInput
                    label="Harga satuan"
                    value={item.unitPrice ?? 0}
                    onRawChange={(raw) => onItemNumber(item.id, "unitPrice", raw)}
                  />
                  <MoneyInput
                    label="Total"
                    value={item.totalPrice}
                    onRawChange={(raw) => onItemNumber(item.id, "totalPrice", raw)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="nota-sheet p-4">
        <div className="nota-head">
          <h2 className="nota-title">Pajak, layanan, diskon</h2>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink/70">
          Isi nominal sesuai struk. Pajak dan biaya layanan dibagi proporsional nanti.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <MoneyInput
            label="Pajak / PB1"
            value={receipt.tax}
            onRawChange={(raw) => onCost("tax", raw)}
          />
          <MoneyInput
            label="Biaya layanan"
            value={receipt.serviceCharge}
            onRawChange={(raw) => onCost("serviceCharge", raw)}
          />
          <MoneyInput
            label="Diskon"
            value={receipt.discount}
            onRawChange={(raw) => onCost("discount", raw)}
          />
        </div>

        <dl className="mt-4 space-y-2 border-t border-dashed border-rule pt-4 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink/70">Subtotal item</dt>
            <dd className="font-mono tabular-nums text-ink">{formatRupiah(totals.subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t-2 border-ink pt-3">
            <dt className="text-sm font-bold uppercase tracking-[0.14em] text-nota">
              Total hitung
            </dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums text-carbon">
              {formatRupiah(totals.grandTotal)}
            </dd>
          </div>
          {totals.extractedGrandTotal !== null ? (
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <dt className="text-ink/70">Total di struk</dt>
              <dd
                className={
                  totals.grandTotalMismatch
                    ? "font-mono tabular-nums text-strike"
                    : "font-mono tabular-nums text-ink/70"
                }
              >
                {formatRupiah(totals.extractedGrandTotal)}
                {totals.grandTotalMismatch ? " · belum sama" : " · cocok"}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>
    </div>
  );
}
