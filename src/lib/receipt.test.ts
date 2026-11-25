import { describe, expect, it } from "vitest";
import {
  applyItemEdit,
  createId,
  createItem,
  emptyReceipt,
  parseQuantity,
  receiptFromExtraction,
  receiptGrandTotal,
  receiptSubtotal,
} from "./receipt";
import type { ReceiptItem } from "./types";

const tea: ReceiptItem = { id: "i1", name: "Es Teh", qty: 3, unitPrice: 8_000, totalPrice: 24_000 };

describe("applyItemEdit", () => {
  it("recomputes the line total from the unit price", () => {
    const item = applyItemEdit(tea, "unitPrice", 9_000);

    expect(item.unitPrice).toBe(9_000);
    expect(item.totalPrice).toBe(27_000);
    expect(item.qty).toBe(3);
  });

  it("recomputes the line total from the quantity", () => {
    const item = applyItemEdit(tea, "qty", 5);

    expect(item.qty).toBe(5);
    expect(item.totalPrice).toBe(40_000);
  });

  it("recomputes the unit price from the line total", () => {
    const item = applyItemEdit(tea, "totalPrice", 30_000);

    expect(item.totalPrice).toBe(30_000);
    expect(item.unitPrice).toBe(10_000);
  });

  it("derives a unit price when the item had none", () => {
    const freeform: ReceiptItem = { id: "i2", name: "Paket", qty: 2, unitPrice: null, totalPrice: 50_000 };
    const item = applyItemEdit(freeform, "qty", 4);

    expect(item.unitPrice).toBe(25_000);
    expect(item.totalPrice).toBe(100_000);
  });
});

describe("parseQuantity", () => {
  it("reads digits and falls back when blank or zero", () => {
    expect(parseQuantity("12", 1)).toBe(12);
    expect(parseQuantity("2 pcs", 1)).toBe(2);
    expect(parseQuantity("", 3)).toBe(3);
    expect(parseQuantity("0", 3)).toBe(3);
  });
});

describe("receipt helpers", () => {
  it("creates unique ids", () => {
    expect(createId()).not.toBe(createId());
  });

  it("builds a blank receipt with one row to type into", () => {
    const receipt = emptyReceipt();

    expect(receipt.items).toHaveLength(1);
    expect(receipt.extractedGrandTotal).toBeNull();
    expect(receiptGrandTotal(receipt)).toBe(0);
  });

  it("maps extraction output, defaulting missing amounts to zero", () => {
    const receipt = receiptFromExtraction({
      merchant: "Warung",
      items: [{ name: "Nasi Goreng", qty: 1, unitPrice: 45_000, totalPrice: 45_000 }],
      subtotal: null,
      tax: 4_950,
      serviceCharge: null,
      discount: null,
      grandTotal: 49_950,
    });

    expect(receipt.tax).toBe(4_950);
    expect(receipt.serviceCharge).toBe(0);
    expect(receipt.discount).toBe(0);
    expect(receipt.extractedGrandTotal).toBe(49_950);
    expect(receiptSubtotal(receipt)).toBe(45_000);
    expect(receiptGrandTotal(receipt)).toBe(49_950);
  });

  it("never returns a negative grand total", () => {
    const receipt = emptyReceipt();
    receipt.items = [createItem({ totalPrice: 10_000, unitPrice: 10_000 })];
    receipt.discount = 25_000;

    expect(receiptGrandTotal(receipt)).toBe(0);
  });
});