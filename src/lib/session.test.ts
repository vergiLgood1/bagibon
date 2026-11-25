import { describe, expect, it } from "vitest";
import {
  initialSession,
  sessionReducer,
  sessionTotals,
  type ReadySession,
  type SessionState,
} from "./session";
import type { Receipt } from "./types";

function receipt(overrides: Partial<Receipt> = {}): Receipt {
  return {
    merchant: "Warung Nusantara",
    items: [{ id: "i1", name: "Nasi Goreng", qty: 1, unitPrice: 45_000, totalPrice: 45_000 }],
    tax: 4_950,
    serviceCharge: 0,
    discount: 0,
    extractedGrandTotal: 49_950,
    ...overrides,
  };
}

function ready(overrides: Partial<Receipt> = {}): ReadySession {
  const processing = sessionReducer(initialSession, {
    type: "processing",
    previewUrl: "blob:preview",
  });
  const state = sessionReducer(processing, {
    type: "extracted",
    receipt: receipt(overrides),
    warnings: [],
  });
  if (state.status !== "ready") throw new Error("expected a ready session");
  return state;
}

describe("sessionReducer", () => {
  it("keeps the preview url when extraction succeeds", () => {
    const state = ready();

    expect(state.previewUrl).toBe("blob:preview");
    expect(state.receipt.items).toHaveLength(1);
  });

  it("clears the receipt and keeps the preview url on failure", () => {
    const processing = sessionReducer(initialSession, {
      type: "processing",
      previewUrl: "blob:preview",
    });
    const state = sessionReducer(processing, {
      type: "failed",
      error: { code: "ai_unavailable", message: "gagal" },
    });

    expect(state.status).toBe("error");
    expect(state.previewUrl).toBe("blob:preview");
    expect(state.receipt).toBeNull();
    expect(state.error?.code).toBe("ai_unavailable");
  });

  it("resets to the idle session", () => {
    expect(sessionReducer(ready(), { type: "reset" })).toEqual(initialSession);
  });

  it("recomputes the line total when the unit price changes", () => {
    const state = sessionReducer(ready({ items: [{ id: "i1", name: "Es Teh", qty: 3, unitPrice: 8_000, totalPrice: 24_000 }] }), {
      type: "updateItemNumber",
      id: "i1",
      field: "unitPrice",
      raw: "9000",
    });

    const item = state.status === "ready" ? state.receipt.items[0] : null;
    expect(item?.unitPrice).toBe(9_000);
    expect(item?.totalPrice).toBe(27_000);
  });

  it("recomputes the unit price when the line total changes", () => {
    const state = sessionReducer(ready({ items: [{ id: "i1", name: "Es Teh", qty: 3, unitPrice: 8_000, totalPrice: 24_000 }] }), {
      type: "updateItemNumber",
      id: "i1",
      field: "totalPrice",
      raw: "30000",
    });

    const item = state.status === "ready" ? state.receipt.items[0] : null;
    expect(item?.totalPrice).toBe(30_000);
    expect(item?.unitPrice).toBe(10_000);
  });

  it("keeps the quantity at one or more", () => {
    const state = sessionReducer(ready(), {
      type: "updateItemNumber",
      id: "i1",
      field: "qty",
      raw: "0",
    });

    const item = state.status === "ready" ? state.receipt.items[0] : null;
    expect(item?.qty).toBe(1);
  });

  it("parses formatted cost amounts", () => {
    const state = sessionReducer(ready(), {
      type: "updateCost",
      field: "serviceCharge",
      raw: "Rp 12.345",
    });

    expect(state.status === "ready" ? state.receipt.serviceCharge : null).toBe(12_345);
  });

  it("renames items and adds or removes them", () => {
    const renamed = sessionReducer(ready(), {
      type: "updateItemName",
      id: "i1",
      raw: "Nasi Goreng Spesial",
    });
    expect(renamed.status === "ready" ? renamed.receipt.items[0].name : null).toBe(
      "Nasi Goreng Spesial",
    );

    const added = sessionReducer(ready(), { type: "addItem" });
    expect(added.status === "ready" ? added.receipt.items : []).toHaveLength(2);

    const removed = sessionReducer(ready(), { type: "removeItem", id: "i1" });
    expect(removed.status === "ready" ? removed.receipt.items : []).toHaveLength(0);
  });

  it("ignores edit actions outside the ready state", () => {
    const state: SessionState = sessionReducer(initialSession, {
      type: "updateCost",
      field: "tax",
      raw: "5000",
    });

    expect(state).toEqual(initialSession);
  });
});

describe("sessionTotals", () => {
  it("matches the printed total when nothing was edited", () => {
    const totals = sessionTotals(ready());

    expect(totals.subtotal).toBe(45_000);
    expect(totals.grandTotal).toBe(49_950);
    expect(totals.grandTotalMismatch).toBe(false);
  });

  it("flags a mismatch after an edit", () => {
    const edited = sessionReducer(ready(), { type: "updateCost", field: "tax", raw: "5000" });
    if (edited.status !== "ready") throw new Error("expected a ready session");

    expect(sessionTotals(edited).grandTotalMismatch).toBe(true);
  });

  it("has no mismatch when the receipt printed no total", () => {
    const totals = sessionTotals(ready({ extractedGrandTotal: null }));

    expect(totals.extractedGrandTotal).toBeNull();
    expect(totals.grandTotalMismatch).toBe(false);
  });
});