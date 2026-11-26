import { describe, expect, it } from "vitest";
import {
  SESSION_STORAGE_KEY,
  SESSION_TTL_MS,
  clearStoredSession,
  decodeSession,
  encodeSession,
  readStoredSession,
  writeStoredSession,
} from "@/lib/persistence";
import { initialSession, sessionReducer, type ReadySession, type SessionState } from "@/lib/session";
import type { Participant, Receipt, ReceiptItem } from "@/lib/types";

const NOW = 1_700_000_000_000;

const nasi: ReceiptItem = {
  id: "i1",
  name: "Nasi Goreng",
  qty: 1,
  unitPrice: 45_000,
  totalPrice: 45_000,
};
const esTeh: ReceiptItem = {
  id: "i2",
  name: "Es Teh",
  qty: 2,
  unitPrice: 8_000,
  totalPrice: 16_000,
};

const receipt: Receipt = {
  merchant: "Warung Nusantara",
  items: [nasi, esTeh],
  tax: 6_100,
  serviceCharge: 0,
  discount: 0,
  extractedGrandTotal: 67_100,
};

const participants: Participant[] = [
  { id: "p1", name: "Andi" },
  { id: "p2", name: "Budi" },
];

function payload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    receipt,
    participants,
    assignments: { i1: ["p1"], i2: ["p1", "p2"] },
    savedAt: NOW,
    ...overrides,
  };
}

function raw(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify(payload(overrides));
}

function ready(): ReadySession {
  let state: SessionState = sessionReducer(initialSession, {
    type: "extracted",
    receipt,
    warnings: [],
  });
  state = sessionReducer(state, { type: "addParticipant", name: "Andi" });
  state = sessionReducer(state, { type: "addParticipant", name: "Budi" });
  if (state.status !== "ready") throw new Error("expected a ready session");
  return state;
}

describe("encodeSession", () => {
  it("keeps the receipt, participants, and assignments of a ready session", () => {
    const state = ready();
    state.assignments = { i1: [state.participants[0].id] };

    const encoded = encodeSession(state, NOW);
    if (encoded === null) throw new Error("expected an encoded session");

    const decoded = decodeSession(encoded, NOW);
    expect(decoded?.receipt).toEqual(receipt);
    expect(decoded?.participants).toEqual(state.participants);
    expect(decoded?.assignments).toEqual(state.assignments);
    expect(decoded?.savedAt).toBe(NOW);
  });

  it("stores no image and drops sessions that are not ready", () => {
    expect(encodeSession(initialSession, NOW)).toBeNull();
    expect(
      encodeSession(
        sessionReducer(initialSession, { type: "processing", previewUrl: "blob:preview" }),
        NOW,
      ),
    ).toBeNull();
    expect(encodeSession(ready(), NOW)).not.toContain("blob:");
  });
});

describe("decodeSession", () => {
  it("round-trips a valid payload", () => {
    expect(decodeSession(raw(), NOW)).toMatchObject({ savedAt: NOW });
  });

  it("discards missing or unparseable storage", () => {
    expect(decodeSession(null, NOW)).toBeNull();
    expect(decodeSession("not json", NOW)).toBeNull();
    expect(decodeSession("[]", NOW)).toBeNull();
  });

  it("discards a payload with fields of the wrong shape", () => {
    expect(decodeSession(raw({ participants: "Andi" }), NOW)).toBeNull();
    expect(decodeSession(raw({ savedAt: "yesterday" }), NOW)).toBeNull();
    expect(decodeSession(raw({ receipt: { ...receipt, tax: -1_000 } }), NOW)).toBeNull();
    expect(decodeSession(raw({ receipt: { ...receipt, items: [{ ...nasi, qty: 0 }] } }), NOW)).toBeNull();
  });

  it("expires after the TTL", () => {
    expect(decodeSession(raw(), NOW + SESSION_TTL_MS)).not.toBeNull();
    expect(decodeSession(raw(), NOW + SESSION_TTL_MS + 1)).toBeNull();
  });

  it("tolerates a clock that is a little ahead but not far", () => {
    expect(decodeSession(raw({ savedAt: NOW + 30_000 }), NOW)).not.toBeNull();
    expect(decodeSession(raw({ savedAt: NOW + 10 * 60_000 }), NOW)).toBeNull();
  });

  it("discards assignments pointing at items or people that are gone", () => {
    expect(decodeSession(raw({ assignments: { gone: ["p1"] } }), NOW)).toBeNull();
    expect(decodeSession(raw({ assignments: { i1: ["ghost"] } }), NOW)).toBeNull();
    expect(decodeSession(raw({ assignments: { i1: [] } }), NOW)).toBeNull();
    expect(decodeSession(raw({ assignments: { i1: ["p1", "p1"] } }), NOW)).toBeNull();
  });

  it("discards duplicate ids or names", () => {
    expect(decodeSession(raw({ participants: [participants[0], participants[0]] }), NOW)).toBeNull();
    expect(
      decodeSession(
        raw({
          participants: [
            { id: "p1", name: "Andi" },
            { id: "p2", name: "andi" },
          ],
        }),
        NOW,
      ),
    ).toBeNull();
    expect(
      decodeSession(raw({ receipt: { ...receipt, items: [nasi, { ...esTeh, id: "i1" }] } }), NOW),
    ).toBeNull();
  });
});

describe("storage wrappers", () => {
  it("writes, reads, and clears through localStorage", () => {
    const store = new Map<string, string>();
    const localStorageStub = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    };
    const original = globalThis.window;
    Object.defineProperty(globalThis, "window", { value: { localStorage: localStorageStub }, configurable: true });

    try {
      writeStoredSession(ready(), NOW);
      expect(store.has(SESSION_STORAGE_KEY)).toBe(true);
      expect(readStoredSession(NOW)?.savedAt).toBe(NOW);

      clearStoredSession();
      expect(readStoredSession(NOW)).toBeNull();
      expect(writeStoredSession(initialSession, NOW)).toBeUndefined();
      expect(store.has(SESSION_STORAGE_KEY)).toBe(false);
    } finally {
      Object.defineProperty(globalThis, "window", { value: original, configurable: true });
    }
  });

  it("survives storage that throws", () => {
    const original = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: {
          getItem: () => {
            throw new Error("denied");
          },
          setItem: () => {
            throw new Error("denied");
          },
          removeItem: () => {
            throw new Error("denied");
          },
        },
      },
      configurable: true,
    });

    try {
      expect(readStoredSession(NOW)).toBeNull();
      expect(() => writeStoredSession(ready(), NOW)).not.toThrow();
      expect(() => clearStoredSession()).not.toThrow();
    } finally {
      Object.defineProperty(globalThis, "window", { value: original, configurable: true });
    }
  });
});
