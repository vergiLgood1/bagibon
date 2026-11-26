import { describe, expect, it } from "vitest";
import { ExtractionError, normalizeExtraction } from "@/lib/extraction";

const base = {
  is_receipt: true,
  merchant: "Warung Nusantara",
  currency: "IDR",
  items: [{ name: "Nasi Goreng", qty: 1, unit_price: 45_000, total_price: 45_000 }],
  subtotal: 45_000,
  tax: 4_950,
  service_charge: 0,
  discount: 0,
  grand_total: 49_950,
};

describe("normalizeExtraction", () => {
  it("maps a well formed payload to integer rupiah", () => {
    const result = normalizeExtraction(base);

    expect(result.isReceipt).toBe(true);
    expect(result.receipt.items).toEqual([
      { name: "Nasi Goreng", qty: 1, unitPrice: 45_000, totalPrice: 45_000 },
    ]);
    expect(result.receipt.tax).toBe(4_950);
    expect(result.warnings).toEqual([]);
  });

  it("accepts formatted money strings", () => {
    const result = normalizeExtraction({
      ...base,
      items: [{ name: "Kopi", qty: 2, unit_price: "22.500", total_price: "45.000" }],
      subtotal: "45.000",
    });

    expect(result.receipt.items[0].totalPrice).toBe(45_000);
    expect(result.receipt.subtotal).toBe(45_000);
  });

  it("derives the line total from unit price and quantity", () => {
    const result = normalizeExtraction({
      ...base,
      items: [{ name: "Teh", qty: 3, unit_price: 8_000, total_price: null }],
      subtotal: null,
    });

    expect(result.receipt.items[0].totalPrice).toBe(24_000);
  });

  it("drops empty placeholder lines", () => {
    const result = normalizeExtraction({
      ...base,
      items: [
        { name: "Nasi Goreng", qty: 1, unit_price: 45_000, total_price: 45_000 },
        { name: "  ", qty: 1, unit_price: null, total_price: 0 },
      ],
    });

    expect(result.receipt.items).toHaveLength(1);
  });

  it("warns when the item sum and grand total disagree", () => {
    const result = normalizeExtraction({
      ...base,
      subtotal: 50_000,
      grand_total: 60_000,
    });

    expect(result.warnings).toContain("item_sum_mismatch");
    expect(result.warnings).toContain("grand_total_mismatch");
  });

  it("treats a receipt without items as not a receipt", () => {
    const result = normalizeExtraction({ ...base, items: [] });

    expect(result.isReceipt).toBe(false);
  });

  it("treats is_receipt false as not a receipt", () => {
    const result = normalizeExtraction({ ...base, is_receipt: false });

    expect(result.isReceipt).toBe(false);
  });

  it("rejects output that does not match the schema", () => {
    expect(() => normalizeExtraction({ items: [] })).toThrow(ExtractionError);
    expect(() => normalizeExtraction(null)).toThrow(ExtractionError);
  });
});