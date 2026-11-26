import { describe, expect, it } from "vitest";
import { errorMessage, retryMessage, WARNING_LABELS } from "@/lib/messages";

describe("errorMessage", () => {
  it("maps every server error code to Indonesian copy", () => {
    for (const code of [
      "invalid_image",
      "image_too_large",
      "not_a_receipt",
      "rate_limited",
      "ai_unavailable",
      "ai_timeout",
      "network",
      "unreadable_response",
      "unknown",
    ]) {
      expect(errorMessage(code, "fallback")).not.toBe("fallback");
    }
  });

  it("falls back to the server message for an unmapped code", () => {
    expect(errorMessage("brand_new_code", "Server said this.")).toBe("Server said this.");
  });
});

describe("retryMessage", () => {
  it("uses seconds under a minute and rounds up to minutes above", () => {
    expect(retryMessage(45)).toBe("Coba lagi dalam 45 detik.");
    expect(retryMessage(60)).toBe("Coba lagi dalam 1 menit.");
    expect(retryMessage(61)).toBe("Coba lagi dalam 2 menit.");
  });
});

describe("WARNING_LABELS", () => {
  it("labels both extraction warnings", () => {
    expect(WARNING_LABELS.item_sum_mismatch).toContain("subtotal");
    expect(WARNING_LABELS.grand_total_mismatch).toContain("total");
  });
});
