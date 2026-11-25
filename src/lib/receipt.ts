import type { ExtractedReceipt } from "./extraction";
import type { Receipt, ReceiptItem, Rupiah } from "./types";

export function createId(): string {
  return globalThis.crypto.randomUUID();
}

export function createItem(overrides: Partial<ReceiptItem> = {}): ReceiptItem {
  return {
    id: createId(),
    name: "",
    qty: 1,
    unitPrice: 0,
    totalPrice: 0,
    ...overrides,
  };
}

export function receiptSubtotal(receipt: Receipt): Rupiah {
  return receipt.items.reduce((sum, item) => sum + item.totalPrice, 0);
}

export function receiptGrandTotal(receipt: Receipt): Rupiah {
  return Math.max(
    0,
    receiptSubtotal(receipt) + receipt.tax + receipt.serviceCharge - receipt.discount,
  );
}

/** A blank receipt so users can type a bill in when the photo is unreadable. */
export function emptyReceipt(): Receipt {
  return {
    merchant: null,
    items: [createItem()],
    tax: 0,
    serviceCharge: 0,
    discount: 0,
    extractedGrandTotal: null,
  };
}

/** Turns validated model output into an editable receipt. */
export function receiptFromExtraction(extracted: ExtractedReceipt): Receipt {
  return {
    merchant: extracted.merchant,
    items: extracted.items.map((item) =>
      createItem({
        name: item.name,
        qty: item.qty,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      }),
    ),
    tax: extracted.tax ?? 0,
    serviceCharge: extracted.serviceCharge ?? 0,
    discount: extracted.discount ?? 0,
    extractedGrandTotal: extracted.grandTotal,
  };
}

/**
 * Quantity is always at least 1. Blank input keeps the current quantity so the
 * field is not fought while the user is typing.
 */
export function parseQuantity(raw: string, fallback: number): number {
  const digits = raw.replace(/\D/g, "");
  if (digits === "") return fallback;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

/**
 * Keeps `unitPrice * qty = totalPrice` true after any edit.
 *
 * - editing `unitPrice` or `qty` recomputes the line total
 * - editing `totalPrice` recomputes the unit price
 */
export function applyItemEdit(
  item: ReceiptItem,
  field: "unitPrice" | "qty" | "totalPrice",
  value: number,
): ReceiptItem {
  if (field === "qty") {
    const qty = value;
    const unitPrice = item.unitPrice ?? Math.round(item.totalPrice / item.qty);
    return { ...item, qty, unitPrice, totalPrice: unitPrice * qty };
  }

  if (field === "unitPrice") {
    return { ...item, unitPrice: value, totalPrice: value * item.qty };
  }

  const unitPrice = Math.round(value / item.qty);
  return { ...item, totalPrice: value, unitPrice };
}