import { describe, expect, it } from "vitest";
import { createId } from "@/lib/id";

describe("createId", () => {
  it("returns a different id on every call", () => {
    expect(createId()).not.toBe(createId());
  });
});
