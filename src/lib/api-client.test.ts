import { afterEach, describe, expect, it, vi } from "vitest";
import { ExtractApiError, extractReceipt } from "./api-client";

const image = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

const successBody = {
  receipt: {
    merchant: "Warung Nusantara",
    items: [{ name: "Nasi Goreng", qty: 1, unitPrice: 45_000, totalPrice: 45_000 }],
    subtotal: 45_000,
    tax: 4_950,
    serviceCharge: 0,
    discount: 0,
    grandTotal: 49_950,
  },
  warnings: ["item_sum_mismatch"],
  meta: { model: "gemini-flash", promptVersion: "extract-v1", latencyMs: 3_120 },
};

function respond(body: unknown, init: ResponseInit = {}): void {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "content-type": "application/json" },
        ...init,
      }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("extractReceipt", () => {
  it("posts to the extract route and returns the validated receipt", async () => {
    respond(successBody);

    const result = await extractReceipt(image);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/extract",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result.receipt.items[0].totalPrice).toBe(45_000);
    expect(result.warnings).toEqual(["item_sum_mismatch"]);
  });

  it("maps error codes and the retry header from the response", async () => {
    respond({ error: { code: "rate_limited", message: "Terlalu banyak." } }, {
      status: 429,
      headers: { "content-type": "application/json", "retry-after": "90" },
    });

    await expect(extractReceipt(image)).rejects.toMatchObject({
      code: "rate_limited",
      message: "Terlalu banyak.",
      retryAfterSeconds: 90,
    });
  });

  it("reports a 422 as not_a_receipt", async () => {
    respond({ error: { code: "not_a_receipt", message: "Tidak terbaca." } }, { status: 422 });

    const error = await extractReceipt(image).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ExtractApiError);
    expect((error as ExtractApiError).code).toBe("not_a_receipt");
  });

  it("rejects a success response that does not match the contract", async () => {
    respond({ receipt: { items: "nope" }, warnings: [] });

    await expect(extractReceipt(image)).rejects.toMatchObject({
      code: "unreadable_response",
    });
  });

  it("maps a network failure to a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(extractReceipt(image)).rejects.toMatchObject({ code: "network" });
  });
});