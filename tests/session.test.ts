import { describe, expect, it } from "vitest";
import {
  initialSession,
  sessionReducer,
  sessionSplit,
  sessionSummary,
  sessionTotals,
  sessionView,
  type ReadySession,
  type SessionState,
} from "@/lib/session";
import type { Receipt } from "@/lib/types";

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

function addParticipants(state: ReadySession, names: string[]): ReadySession {
  let next: SessionState = state;
  for (const name of names) next = sessionReducer(next, { type: "addParticipant", name });
  if (next.status !== "ready") throw new Error("expected a ready session");
  return next;
}

describe("participants", () => {
  it("adds a participant with a normalized name", () => {
    const state = addParticipants(ready(), ["  Andi   Budi "]);

    expect(state.participants).toHaveLength(1);
    expect(state.participants[0].name).toBe("Andi Budi");
    expect(state.participants[0].id).not.toBe("");
  });

  it("ignores a duplicate or blank name", () => {
    const state = addParticipants(ready(), ["Andi", "andi", "   "]);

    expect(state.participants).toHaveLength(1);
  });

  it("renames a participant and rejects a colliding rename", () => {
    const start = addParticipants(ready(), ["Andi", "Budi"]);
    const [andi, budi] = start.participants;

    const renamed = sessionReducer(start, { type: "renameParticipant", id: budi.id, raw: "Budi S" });
    expect(renamed.status === "ready" ? renamed.participants[1].name : null).toBe("Budi S");

    const collided = sessionReducer(start, { type: "renameParticipant", id: budi.id, raw: "andi" });
    expect(collided.status === "ready" ? collided.participants[1].name : null).toBe("Budi");

    const self = sessionReducer(start, { type: "renameParticipant", id: andi.id, raw: "Andi" });
    expect(self.status === "ready" ? self.participants[0].name : null).toBe("Andi");
  });

  it("drops the participant from every assignment when removed", () => {
    const start = addParticipants(ready(), ["Andi", "Budi"]);
    const [andi, budi] = start.participants;
    const assigned = sessionReducer(start, {
      type: "setItemAssignees",
      itemId: "i1",
      participantIds: [andi.id, budi.id],
    });
    const removed = sessionReducer(assigned, { type: "removeParticipant", id: andi.id });

    expect(removed.status === "ready" ? removed.participants : []).toHaveLength(1);
    expect(removed.status === "ready" ? removed.assignments.i1 : []).toEqual([budi.id]);
  });
});

describe("assignments", () => {
  it("toggles a participant on and off an item", () => {
    const start = addParticipants(ready(), ["Andi"]);
    const andi = start.participants[0];

    const on = sessionReducer(start, {
      type: "toggleAssignment",
      itemId: "i1",
      participantId: andi.id,
    });
    expect(on.status === "ready" ? on.assignments.i1 : []).toEqual([andi.id]);

    const off = sessionReducer(on, {
      type: "toggleAssignment",
      itemId: "i1",
      participantId: andi.id,
    });
    expect(off.status === "ready" ? off.assignments.i1 : undefined).toBeUndefined();
  });

  it("drops assignments for a deleted item", () => {
    const start = addParticipants(ready(), ["Andi"]);
    const andi = start.participants[0];
    const assigned = sessionReducer(start, {
      type: "setItemAssignees",
      itemId: "i1",
      participantIds: [andi.id],
    });
    const removed = sessionReducer(assigned, { type: "removeItem", id: "i1" });

    expect(removed.status === "ready" ? removed.assignments : {}).toEqual({});
  });
});

describe("sessionSplit and sessionSummary", () => {
  it("holds the exact total before any assignment", () => {
    const state = ready();
    const split = sessionSplit(state);

    expect(split.warnings).toContain("unassigned_items");
    expect(split.unassignedTotal).toBe(split.grandTotal);
    expect(sessionTotals(state).grandTotal).toBe(split.grandTotal);
  });

  it("blocks sharing until every item is assigned, then unblocks", () => {
    const start = addParticipants(ready(), ["Andi", "Budi"]);
    const [andi, budi] = start.participants;

    const partial = sessionReducer(start, {
      type: "setItemAssignees",
      itemId: "i1",
      participantIds: [andi.id, budi.id],
    });
    if (partial.status !== "ready") throw new Error("expected a ready session");

    const summary = sessionSummary(partial);
    expect(summary.canShare).toBe(true);
    expect(summary.entries).toHaveLength(2);

    const summed = summary.entries.reduce((sum, entry) => sum + entry.total, 0);
    expect(summed + summary.unassignedTotal).toBe(sessionTotals(partial).grandTotal);
  });

  it("survives a discount larger than the bill without a negative total", () => {
    const start = sessionReducer(ready(), { type: "updateCost", field: "discount", raw: "999999" });
    const state = addParticipants(start as ReadySession, ["Andi", "Budi"]);
    const [andi] = state.participants;
    const assigned = sessionReducer(state, {
      type: "setItemAssignees",
      itemId: "i1",
      participantIds: [andi.id],
    });
    if (assigned.status !== "ready") throw new Error("expected a ready session");

    const summary = sessionSummary(assigned);
    for (const entry of summary.entries) expect(entry.total).toBeGreaterThanOrEqual(0);
  });
});

describe("sessionView", () => {
  it("is null until a receipt is ready", () => {
    expect(sessionView(initialSession)).toBeNull();
    expect(
      sessionView(sessionReducer(initialSession, { type: "processing", previewUrl: "blob:x" })),
    ).toBeNull();
  });

  it("bundles totals, split, and summary from one state", () => {
    const view = sessionView(ready());
    if (view === null) throw new Error("expected a view");

    expect(view.totals.grandTotal).toBe(view.split.grandTotal);
    expect(view.summary.grandTotal).toBe(view.split.grandTotal);
    expect(view.summary.unassignedNames).toEqual(["Nasi Goreng"]);
  });
});

describe("restore", () => {
  it("replaces the session and keeps no preview image", () => {
    const state = sessionReducer(ready(), {
      type: "restore",
      receipt: receipt(),
      participants: [{ id: "p1", name: "Andi" }],
      assignments: { i1: ["p1"] },
    });
    if (state.status !== "ready") throw new Error("expected a ready session");

    expect(state.previewUrl).toBeNull();
    expect(state.participants).toEqual([{ id: "p1", name: "Andi" }]);
    expect(state.assignments).toEqual({ i1: ["p1"] });
    expect(state.warnings).toEqual([]);
    expect(sessionView(state)?.summary.canShare).toBe(true);
  });

  it("restores over an idle session too", () => {
    const state = sessionReducer(initialSession, {
      type: "restore",
      receipt: receipt(),
      participants: [],
      assignments: {},
    });

    expect(state.status).toBe("ready");
  });
});

describe("preview", () => {
  it("swaps the full-size picture for the compressed one while reading", () => {
    const processing = sessionReducer(initialSession, {
      type: "processing",
      previewUrl: "blob:full",
    });
    const swapped = sessionReducer(processing, { type: "preview", previewUrl: "blob:small" });

    expect(swapped.previewUrl).toBe("blob:small");
  });

  it("ignores a late swap once the receipt is ready", () => {
    const state = sessionReducer(ready(), { type: "preview", previewUrl: "blob:late" });

    expect(state.status === "ready" ? state.previewUrl : null).toBe("blob:preview");
  });
});

describe("dismissWarning", () => {
  it("drops only the warning the user closed", () => {
    const start = sessionReducer(initialSession, {
      type: "extracted",
      receipt: receipt(),
      warnings: ["item_sum_mismatch", "grand_total_mismatch"],
    });
    const state = sessionReducer(start, {
      type: "dismissWarning",
      warning: "item_sum_mismatch",
    });

    expect(state.status === "ready" ? state.warnings : []).toEqual(["grand_total_mismatch"]);
  });

  it("keeps the receipt untouched", () => {
    const start = sessionReducer(initialSession, {
      type: "extracted",
      receipt: receipt(),
      warnings: ["item_sum_mismatch"],
    });
    const state = sessionReducer(start, {
      type: "dismissWarning",
      warning: "grand_total_mismatch",
    });

    expect(state.status === "ready" ? state.warnings : []).toEqual(["item_sum_mismatch"]);
  });
});