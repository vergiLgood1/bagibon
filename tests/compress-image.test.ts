import { describe, expect, it } from "vitest";
import { fitWithin, isAcceptedImageType, MAX_EDGE, MAX_SELECTION_BYTES, uploadProblem } from "@/lib/compress-image";

describe("fitWithin", () => {
  it("scales the longest edge down to the cap", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("never upscales small images", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it("handles extreme aspect ratios without collapsing to zero", () => {
    expect(fitWithin(1, 5000, 1600)).toEqual({ width: 1, height: 1600 });
    expect(fitWithin(0, 0, 1600)).toEqual({ width: 1, height: 1 });
  });

  it("uses the default cap", () => {
    expect(fitWithin(5000, 2500).width).toBe(MAX_EDGE);
  });
});

describe("isAcceptedImageType", () => {
  it("accepts the formats the API validates by magic bytes", () => {
    expect(isAcceptedImageType("image/jpeg")).toBe(true);
    expect(isAcceptedImageType("image/png")).toBe(true);
    expect(isAcceptedImageType("image/webp")).toBe(true);
    expect(isAcceptedImageType("image/svg+xml")).toBe(false);
    expect(isAcceptedImageType("application/pdf")).toBe(false);
  });
});

describe("uploadProblem", () => {
  it("passes a normal photo through", () => {
    expect(uploadProblem({ type: "image/jpeg", size: 3_200_000 })).toBeNull();
  });

  it("rejects a format the API would refuse anyway", () => {
    expect(uploadProblem({ type: "application/pdf", size: 1_000 })).toBe("unsupported_type");
  });

  it("rejects files over the selection cap, and accepts the cap itself", () => {
    expect(uploadProblem({ type: "image/png", size: MAX_SELECTION_BYTES + 1 })).toBe("too_large");
    expect(uploadProblem({ type: "image/png", size: MAX_SELECTION_BYTES })).toBeNull();
  });

  it("checks the format before the size", () => {
    expect(uploadProblem({ type: "image/gif", size: MAX_SELECTION_BYTES + 1 })).toBe("unsupported_type");
  });
});