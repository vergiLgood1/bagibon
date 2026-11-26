import { describe, expect, it } from "vitest";
import {
  MAX_NAME_LENGTH,
  MAX_PARTICIPANTS,
  createParticipant,
  initials,
  nameProblem,
  normalizeName,
  removeParticipant,
  renameParticipant,
} from "@/lib/participants";
import type { Participant } from "@/lib/types";

function participant(id: string, name: string): Participant {
  return { id, name };
}

const andi = participant("p1", "Andi");
const budi = participant("p2", "Budi");

describe("normalizeName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeName("  Andi   Budi  ")).toBe("Andi Budi");
    expect(normalizeName("\tA\u00a0B\n")).toBe("A B");
  });
});

describe("nameProblem", () => {
  it("accepts a fresh name", () => {
    expect(nameProblem("Citra", [andi, budi])).toBeNull();
  });

  it("rejects blank names", () => {
    expect(nameProblem("   ", [andi])).toBe("empty");
  });

  it("rejects names past the length cap", () => {
    expect(nameProblem("x".repeat(MAX_NAME_LENGTH + 1), [andi])).toBe("too_long");
    expect(nameProblem("x".repeat(MAX_NAME_LENGTH), [andi])).toBeNull();
  });

  it("rejects duplicates regardless of case and spacing", () => {
    expect(nameProblem("andi", [andi, budi])).toBe("duplicate");
    expect(nameProblem("  BUDI ", [andi, budi])).toBe("duplicate");
  });

  it("lets a participant keep their own name while renaming", () => {
    expect(nameProblem("Andi", [andi, budi], "p1")).toBeNull();
    expect(nameProblem("Budi", [andi, budi], "p1")).toBe("duplicate");
  });

  it("stops the list at the participant cap", () => {
    const full = Array.from({ length: MAX_PARTICIPANTS }, (_, index) =>
      participant(`p${index}`, `Orang ${index}`),
    );
    expect(nameProblem("Satu Lagi", full)).toBe("limit");
    // Renaming inside a full list stays allowed.
    expect(nameProblem("Nama Baru", full, "p0")).toBeNull();
  });
});

describe("createParticipant", () => {
  it("normalizes the name and assigns an id", () => {
    const created = createParticipant("  Rina  Wati ");

    expect(created.name).toBe("Rina Wati");
    expect(created.id).not.toBe("");
  });
});

describe("renameParticipant and removeParticipant", () => {
  it("renames one participant and leaves the rest alone", () => {
    const renamed = renameParticipant([andi, budi], "p2", "  Budi   Santoso ");

    expect(renamed[1].name).toBe("Budi Santoso");
    expect(renamed[0]).toEqual(andi);
  });

  it("removes by id", () => {
    expect(removeParticipant([andi, budi], "p1")).toEqual([budi]);
    expect(removeParticipant([andi, budi], "missing")).toEqual([andi, budi]);
  });
});

describe("initials", () => {
  it("takes one letter from each of the first two words", () => {
    expect(initials("Andi Budi")).toBe("AB");
  });

  it("takes two letters from a single word", () => {
    expect(initials("Andi")).toBe("AN");
    expect(initials("A")).toBe("A");
  });

  it("falls back for a blank name", () => {
    expect(initials("   ")).toBe("?");
  });
});
