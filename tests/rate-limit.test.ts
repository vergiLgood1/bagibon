import { beforeEach, describe, expect, it } from "vitest";
import { consume, resetRateLimits } from "@/lib/rate-limit";

describe("consume", () => {
  beforeEach(resetRateLimits);

  it("allows requests up to the limit", () => {
    const start = 1_000_000;

    expect(consume("ip:1", 2, 1_000, start).allowed).toBe(true);
    const second = consume("ip:1", 2, 1_000, start + 10);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const third = consume("ip:1", 2, 1_000, start + 20);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBe(1);
  });

  it("starts a fresh window after expiry", () => {
    const start = 1_000_000;

    consume("ip:2", 1, 1_000, start);
    expect(consume("ip:2", 1, 1_000, start + 500).allowed).toBe(false);
    expect(consume("ip:2", 1, 1_000, start + 1_001).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    const start = 1_000_000;

    consume("ip:3", 1, 1_000, start);

    expect(consume("ip:4", 1, 1_000, start).allowed).toBe(true);
  });
});