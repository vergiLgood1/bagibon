import { describe, expect, it } from "vitest";
import { formatRupiah, parseRupiah } from "@/lib/money";

describe("parseRupiah", () => {
  it("parses plain and grouped integers", () => {
    expect(parseRupiah("1234000")).toBe(1_234_000);
    expect(parseRupiah("1.234.000")).toBe(1_234_000);
    expect(parseRupiah("1,234,000")).toBe(1_234_000);
    expect(parseRupiah("Rp 1.234.000")).toBe(1_234_000);
    expect(parseRupiah("Rp1.234.000")).toBe(1_234_000);
  });

  it("parses decimal separators used on receipts", () => {
    expect(parseRupiah("45.000,00")).toBe(45_000);
    expect(parseRupiah("45,000.00")).toBe(45_000);
    expect(parseRupiah("12.5")).toBe(13);
  });

  it("rounds numbers to integer rupiah", () => {
    expect(parseRupiah(45_000.4)).toBe(45_000);
    expect(parseRupiah(45_000.6)).toBe(45_001);
  });

  it("returns zero and null for edge inputs", () => {
    expect(parseRupiah("Rp 0")).toBe(0);
    expect(parseRupiah("")).toBeNull();
    expect(parseRupiah("abc")).toBeNull();
    expect(parseRupiah(null)).toBeNull();
    expect(parseRupiah(undefined)).toBeNull();
    expect(parseRupiah(Number.NaN)).toBeNull();
  });

  it("rejects negative amounts", () => {
    expect(parseRupiah("-5.000")).toBeNull();
    expect(parseRupiah(-1)).toBe(0);
  });
});

describe("formatRupiah", () => {
  it("formats with Indonesian thousands separators", () => {
    expect(formatRupiah(1_234_000)).toBe("Rp 1.234.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });
});