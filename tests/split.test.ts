import { describe, expect, it } from "vitest";
import { allocate, allocatePool, splitBill, type SplitInput } from "@/lib/split";
import type { Assignments, Participant, ReceiptItem } from "@/lib/types";

function item(id: string, totalPrice: number, qty = 1): ReceiptItem {
  return { id, name: id, qty, unitPrice: qty > 0 ? totalPrice / qty : null, totalPrice };
}

function person(id: string): Participant {
  return { id, name: id };
}

function input(overrides: Partial<SplitInput> = {}): SplitInput {
  return {
    items: [],
    tax: 0,
    serviceCharge: 0,
    discount: 0,
    participants: [],
    assignments: {},
    ...overrides,
  };
}

describe("allocate", () => {
  it("gives leftover rupiah to the earliest buckets", () => {
    expect(allocate(10, 3)).toEqual([4, 3, 3]);
    expect(allocate(100, 3)).toEqual([34, 33, 33]);
    expect(allocate(0, 2)).toEqual([0, 0]);
  });

  it("rejects invalid arguments", () => {
    expect(() => allocate(10, 0)).toThrow(RangeError);
    expect(() => allocate(-1, 2)).toThrow(RangeError);
    expect(() => allocate(10.5, 2)).toThrow(RangeError);
  });
});

describe("allocatePool", () => {
  it("follows weights exactly when they divide evenly", () => {
    expect(allocatePool(10_000, [0.6, 0.4])).toEqual([6_000, 4_000]);
    expect(allocatePool(0, [0.5, 0.5])).toEqual([0, 0]);
  });

  it("sums to the amount for repeating fractions", () => {
    const third = 1 / 3;
    const pool = allocatePool(10, [third, third, third]);
    expect(pool).toEqual([4, 3, 3]);
    expect(pool.reduce((sum, value) => sum + value, 0)).toBe(10);
  });
});

describe("splitBill", () => {
  it("gives a single participant the whole bill", () => {
    const result = splitBill(
      input({
        items: [item("nasi", 45_000)],
        tax: 4_950,
        participants: [person("andi")],
        assignments: { nasi: ["andi"] },
      }),
    );

    expect(result.perParticipant).toHaveLength(1);
    expect(result.perParticipant[0].total).toBe(49_950);
    expect(result.unassignedTotal).toBe(0);
    expect(result.grandTotal).toBe(49_950);
  });

  it("splits a shared item evenly with deterministic rounding", () => {
    const result = splitBill(
      input({
        items: [item("pizza", 45_001)],
        participants: [person("a"), person("b")],
        assignments: { pizza: ["a", "b"] },
      }),
    );

    expect(result.perParticipant[0].itemSubtotal).toBe(22_501);
    expect(result.perParticipant[1].itemSubtotal).toBe(22_500);
  });

  it("allocates tax and service proportionally to item spend", () => {
    const result = splitBill(
      input({
        items: [item("a", 60_000), item("b", 40_000)],
        tax: 10_000,
        serviceCharge: 5_000,
        participants: [person("andi"), person("budi")],
        assignments: { a: ["andi"], b: ["budi"] },
      }),
    );

    expect(result.perParticipant[0].taxShare).toBe(6_000);
    expect(result.perParticipant[1].taxShare).toBe(4_000);
    expect(result.perParticipant[0].serviceShare).toBe(3_000);
    expect(result.perParticipant[1].serviceShare).toBe(2_000);
    expect(result.perParticipant[0].total).toBe(69_000);
    expect(result.perParticipant[1].total).toBe(46_000);
  });

  it("applies the discount proportionally", () => {
    const result = splitBill(
      input({
        items: [item("a", 60_000), item("b", 40_000)],
        discount: 10_000,
        participants: [person("andi"), person("budi")],
        assignments: { a: ["andi"], b: ["budi"] },
      }),
    );

    expect(result.perParticipant[0].discountShare).toBe(6_000);
    expect(result.perParticipant[1].discountShare).toBe(4_000);
    expect(result.perParticipant[0].total).toBe(54_000);
    expect(result.perParticipant[1].total).toBe(36_000);
  });

  it("tracks unassigned items as their own bucket", () => {
    const result = splitBill(
      input({
        items: [item("a", 50_000), item("b", 50_000)],
        tax: 10_000,
        participants: [person("andi")],
        assignments: { a: ["andi"] },
      }),
    );

    expect(result.unassignedItemIds).toEqual(["b"]);
    expect(result.warnings).toContain("unassigned_items");
    expect(result.unassignedTotal).toBe(55_000);
    expect(result.perParticipant[0].total).toBe(55_000);
    expect(result.perParticipant[0].total + result.unassignedTotal).toBe(result.grandTotal);
  });

  it("caps the discount at the total and warns", () => {
    const result = splitBill(
      input({
        items: [item("a", 50_000)],
        tax: 5_000,
        discount: 200_000,
        participants: [person("andi")],
        assignments: { a: ["andi"] },
      }),
    );

    expect(result.appliedDiscount).toBe(55_000);
    expect(result.warnings).toContain("discount_exceeds_total");
    expect(result.grandTotal).toBe(0);
    expect(result.perParticipant[0].total).toBe(0);
  });

  it("keeps every total non-negative when the discount covers only tax and service", () => {
    const result = splitBill(
      input({
        tax: 6_502,
        serviceCharge: 9_043,
        discount: 24_404,
        participants: [person("a"), person("b")],
      }),
    );

    expect(result.appliedDiscount).toBe(15_545);
    expect(result.perParticipant.every((share) => share.total >= 0)).toBe(true);
    expect(result.perParticipant.reduce((sum, share) => sum + share.total, 0)).toBe(0);
  });

  it("treats every item as unassigned without participants", () => {
    const result = splitBill(input({ items: [item("a", 50_000)], tax: 5_000 }));

    expect(result.warnings).toContain("no_participants");
    expect(result.perParticipant).toEqual([]);
    expect(result.unassignedTotal).toBe(55_000);
    expect(result.unassignedTotal).toBe(result.grandTotal);
  });

  it("ignores duplicate and unknown participant ids on an item", () => {
    const result = splitBill(
      input({
        items: [item("a", 30_000)],
        participants: [person("andi")],
        assignments: { a: ["andi", "andi", "ghost"] },
      }),
    );

    expect(result.perParticipant[0].itemSubtotal).toBe(30_000);
    expect(result.unassignedTotal).toBe(0);
  });

  it("handles an empty receipt", () => {
    const result = splitBill(input({ participants: [person("andi")] }));

    expect(result.itemsTotal).toBe(0);
    expect(result.grandTotal).toBe(0);
    expect(result.perParticipant[0].total).toBe(0);
  });

  it("rejects invalid amounts", () => {
    expect(() => splitBill(input({ tax: -1 }))).toThrow(RangeError);
    expect(() => splitBill(input({ discount: 10.5 }))).toThrow(RangeError);
    expect(() => splitBill(input({ items: [item("a", 1_000, 0)] }))).toThrow(RangeError);
  });
});

describe("split invariants (randomized)", () => {
  it("keeps totals exact across 1000 random bills", () => {
    const random = mulberry32(20261125);

    for (let run = 0; run < 1000; run += 1) {
      const participantCount = Math.floor(random() * 7);
      const participants = Array.from({ length: participantCount }, (_, index) =>
        person(`p${index}`),
      );

      const itemCount = Math.floor(random() * 13);
      const items = Array.from({ length: itemCount }, (_, index) =>
        item(`i${index}`, Math.floor(random() * 200_000)),
      );

      const assignments: Assignments = {};
      let unassignedItemsTotal = 0;
      for (const current of items) {
        const assignees = participants
          .map((participant) => participant.id)
          .filter(() => random() < 0.5);
        if (assignees.length > 0) assignments[current.id] = assignees;
        else unassignedItemsTotal += current.totalPrice;
      }

      const tax = Math.floor(random() * 20_000);
      const serviceCharge = Math.floor(random() * 15_000);
      const discount = Math.floor(random() * 25_000);

      const result = splitBill(
        input({ items, participants, assignments, tax, serviceCharge, discount }),
      );

      const participantTotal = result.perParticipant.reduce(
        (sum, share) => sum + share.total,
        0,
      );
      expect(participantTotal + result.unassignedTotal).toBe(result.grandTotal);

      const itemSubtotal = result.perParticipant.reduce(
        (sum, share) => sum + share.itemSubtotal,
        0,
      );
      expect(itemSubtotal + unassignedItemsTotal).toBe(result.itemsTotal);

      for (const share of result.perParticipant) {
        const sharesSum = share.items.reduce((sum, entry) => sum + entry.share, 0);
        expect(sharesSum).toBe(share.itemSubtotal);
        expect(share.total).toBeGreaterThanOrEqual(0);
      }

      expect(result.unassignedTotal).toBeGreaterThanOrEqual(0);
    }
  });
});

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}