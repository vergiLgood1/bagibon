import { describe, expect, it } from "vitest";
import { blockedReasonMessage, buildSummary, summaryToText } from "@/lib/summary";
import { splitBill } from "@/lib/split";
import type { Assignments, Participant, Receipt, ReceiptItem } from "@/lib/types";

const andi: Participant = { id: "p1", name: "Andi" };
const budi: Participant = { id: "p2", name: "Budi" };

const nasi: ReceiptItem = { id: "i1", name: "Nasi Goreng", qty: 1, unitPrice: 45_000, totalPrice: 45_000 };
const esTeh: ReceiptItem = { id: "i2", name: "Es Teh Manis", qty: 2, unitPrice: 8_000, totalPrice: 16_000 };
const kerupuk: ReceiptItem = { id: "i3", name: "Kerupuk", qty: 1, unitPrice: 5_000, totalPrice: 5_000 };

function receipt(overrides: Partial<Receipt> = {}): Receipt {
  return {
    merchant: "Warung Nusantara",
    items: [nasi, esTeh],
    tax: 6_100,
    serviceCharge: 0,
    discount: 0,
    extractedGrandTotal: 67_100,
    ...overrides,
  };
}

function summaryFor(overrides: { items?: ReceiptItem[]; assignments?: Assignments; participants?: Participant[]; receipt?: Partial<Receipt> }) {
  const receiptValue = receipt({ items: overrides.items ?? [nasi, esTeh], ...overrides.receipt });
  const participants = overrides.participants ?? [andi, budi];
  const assignments = overrides.assignments ?? { i1: ["p1"], i2: ["p1", "p2"] };
  const split = splitBill({
    items: receiptValue.items,
    tax: receiptValue.tax,
    serviceCharge: receiptValue.serviceCharge,
    discount: receiptValue.discount,
    participants,
    assignments,
  });

  return { summary: buildSummary({ participants, receipt: receiptValue, split }), split };
}

describe("buildSummary", () => {
  it("lists each participant with their items and proportional tax", () => {
    const { summary } = summaryFor({});

    expect(summary.entries).toHaveLength(2);
    expect(summary.entries[0]).toMatchObject({ name: "Andi", initials: "AN", total: 58_300 });
    expect(summary.entries[1]).toMatchObject({ name: "Budi", initials: "BU", total: 8_800 });
    expect(summary.grandTotal).toBe(67_100);
    expect(summary.canShare).toBe(true);
    expect(summary.blockedReason).toBeNull();
  });

  it("marks items shared by more than one participant", () => {
    const { summary } = summaryFor({});

    const andiLines = summary.entries[0].lines.map((line) => line.label);
    expect(andiLines).toContain("Nasi Goreng x1");
    expect(andiLines).toContain("Es Teh Manis x2 (dibagi 2)");
    expect(andiLines).toContain("Pajak (10%)");
  });

  it("describes the rate from the bill, not from one participant's slice", () => {
    const { summary } = summaryFor({
      items: [nasi, esTeh, kerupuk],
      assignments: { i1: ["p1"], i2: ["p1", "p2"], i3: ["p2"] },
      receipt: { tax: 6_600 },
    });

    const labels = summary.entries.flatMap((entry) => entry.lines.map((line) => line.label));
    expect(labels.filter((label) => label === "Pajak (10%)")).toHaveLength(2);
  });

  it("keeps the printed total inside the participant recap", () => {
    const { summary, split } = summaryFor({
      items: [nasi, esTeh, kerupuk],
      assignments: { i1: ["p1"], i2: ["p1", "p2"] },
    });

    const summed = summary.entries.reduce((sum, entry) => sum + entry.total, 0);
    expect(summed + summary.unassignedTotal).toBe(split.grandTotal);
    expect(summary.canShare).toBe(false);
    expect(summary.blockedReason).toBe("unassigned_items");
    expect(summary.unassignedNames).toEqual(["Kerupuk"]);
  });

  it("blocks sharing with no participants", () => {
    const { summary } = summaryFor({ participants: [], assignments: {} });

    expect(summary.canShare).toBe(false);
    expect(summary.blockedReason).toBe("no_participants");
    expect(summary.entries).toEqual([]);
  });

  it("shows a discount as a negative line", () => {
    const { summary } = summaryFor({ receipt: { discount: 10_000 } });

    const discountLines = summary.entries.flatMap((entry) =>
      entry.lines.filter((line) => line.kind === "discount"),
    );
    expect(discountLines.length).toBeGreaterThan(0);
    expect(discountLines[0].negative).toBe(true);
  });

  it("omits the rate when the receipt has no tax", () => {
    const { summary } = summaryFor({ receipt: { tax: 0 } });

    const labels = summary.entries.flatMap((entry) => entry.lines.map((line) => line.label));
    expect(labels.some((label) => label.startsWith("Pajak"))).toBe(false);
  });
});

describe("summaryToText", () => {
  it("writes WhatsApp-ready plain text", () => {
    const { summary } = summaryFor({});

    expect(summaryToText(summary)).toBe(
      [
        "*bagibon — Bagi Bon*",
        "Total: Rp 67.100",
        "",
        "*Andi* — Rp 58.300",
        "• Nasi Goreng x1 — Rp 45.000",
        "• Es Teh Manis x2 (dibagi 2) — Rp 8.000",
        "• Pajak (10%) — Rp 5.300",
        "",
        "*Budi* — Rp 8.800",
        "• Es Teh Manis x2 (dibagi 2) — Rp 8.000",
        "• Pajak (10%) — Rp 800",
      ].join("\n"),
    );
  });

  it("adds an unassigned block when items are left over", () => {
    const { summary } = summaryFor({
      items: [nasi, esTeh, kerupuk],
      assignments: { i1: ["p1"], i2: ["p1", "p2"] },
    });

    const text = summaryToText(summary);
    expect(text).toContain("*Belum dibagi*");
    expect(text).toContain("• Kerupuk");
  });

  it("marks discounts with a minus", () => {
    const { summary } = summaryFor({ receipt: { discount: 10_000 } });

    expect(summaryToText(summary)).toContain("• Diskon — - Rp");
  });
});

describe("blockedReasonMessage", () => {
  it("explains each blocker and stays quiet otherwise", () => {
    expect(blockedReasonMessage("no_participants")).toContain("peserta");
    expect(blockedReasonMessage("unassigned_items")).toContain("belum di-assign");
    expect(blockedReasonMessage(null)).toBe("");
  });
});
