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
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40"
        >
          <ul className="space-y-2 text-sm text-amber-900 dark:text-amber-100">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2">
                <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="flex-1">{WARNING_LABELS[warning]}</span>
                <button
                  type="button"
                  onClick={() => onDismissWarning(warning)}
                  aria-label={`Tutup peringatan: ${WARNING_LABELS[warning]}`}
                  className="rounded-md p-1 text-amber-700 transition hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/40"
                >
                  <X aria-hidden className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Item struk</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {receipt.merchant ?? "Tanpa nama merchant"} · {receipt.items.length} item
            </p>
          </div>
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            <Plus aria-hidden className="h-4 w-4" />
            Tambah item
          </button>
        </header>

        {receipt.items.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            Belum ada item. Tambahkan item dari struk.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {receipt.items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
              >
                <div className="flex items-end gap-3">
                  <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-zinc-500">
                    Nama item
                    <input
                      type="text"
                      value={item.name}
                      onChange={(event) => onItemName(item.id, event.target.value)}
                      placeholder="Nama item"
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Hapus ${item.name || "item"}`}
                    className="rounded-lg border border-zinc-300 p-2.5 text-zinc-600 transition hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-red-950/40"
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

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Pajak, layanan, diskon
        </h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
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

        <dl className="mt-4 space-y-2 border-t border-dashed border-zinc-200 pt-4 text-sm dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <dt className="text-zinc-600 dark:text-zinc-400">Subtotal item</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-50">
              {formatRupiah(totals.subtotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-base">
            <dt className="font-medium text-zinc-900 dark:text-zinc-50">Total hitung</dt>
            <dd className="font-semibold text-zinc-900 dark:text-zinc-50">
              {formatRupiah(totals.grandTotal)}
            </dd>
          </div>
          {totals.extractedGrandTotal !== null ? (
            <div className="flex items-center justify-between text-xs">
              <dt className="text-zinc-500">Total di struk</dt>
              <dd
                className={
                  totals.grandTotalMismatch
                    ? "font-medium text-amber-700 dark:text-amber-400"
                    : "text-zinc-500"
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
