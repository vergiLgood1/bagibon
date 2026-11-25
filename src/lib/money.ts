import type { Rupiah } from "./types";

const formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(amount: Rupiah): string {
  return `Rp ${formatter.format(amount)}`;
}

/**
 * Parses receipt money text into integer rupiah.
 *
 * Accepts `1.234.000`, `1,234,000`, `Rp 1.234.000`, `45.000,00`, `45,000.00`,
 * plain digits, and numbers. Returns `null` for anything unparseable or negative.
 */
export function parseRupiah(value: unknown): Rupiah | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? toRupiah(value) : null;
  }
  if (typeof value !== "string") return null;
  if (value.includes("-")) return null;

  const cleaned = value
    .replace(/[\s\u00a0]/g, "")
    .replace(/^rp\.?/i, "")
    .replace(/[^\d.,]/g, "");

  if (cleaned === "") return null;

  const normalized = normalizeSeparators(cleaned);
  if (normalized === null) return null;

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? toRupiah(parsed) : null;
}

function toRupiah(value: number): Rupiah {
  return Math.max(0, Math.round(value));
}

function normalizeSeparators(cleaned: string): string | null {
  const lastDot = cleaned.lastIndexOf(".");
  const lastComma = cleaned.lastIndexOf(",");

  if (lastDot !== -1 && lastComma !== -1) {
    const decimalSeparator = lastDot > lastComma ? "." : ",";
    const thousandSeparator = decimalSeparator === "." ? "," : ".";
    const parts = cleaned.split(thousandSeparator).join("").split(decimalSeparator);
    if (parts.length > 2) return null;
    return parts.length === 2 ? `${parts[0]}.${parts[1]}` : parts[0];
  }

  if (lastDot !== -1 || lastComma !== -1) {
    const separator = lastDot !== -1 ? "." : ",";
    const parts = cleaned.split(separator);
    const grouped = parts.length > 2 || parts.slice(1).every((part) => part.length === 3);
    if (grouped) return parts.join("");
    if (parts.length === 2 && parts[1].length <= 2) return `${parts[0]}.${parts[1]}`;
    return null;
  }

  return cleaned;
}