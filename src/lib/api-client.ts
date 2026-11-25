import { z } from "zod";
import type { ExtractionWarning } from "./extraction";
import type { ExtractedReceipt } from "./extraction";
import { errorMessage } from "./messages";

const itemSchema = z.object({
  name: z.string(),
  qty: z.number().int().positive(),
  unitPrice: z.number().int().nullable(),
  totalPrice: z.number().int().nonnegative(),
});

const receiptSchema = z.object({
  merchant: z.string().nullable(),
  items: z.array(itemSchema),
  subtotal: z.number().int().nullable(),
  tax: z.number().int().nullable(),
  serviceCharge: z.number().int().nullable(),
  discount: z.number().int().nullable(),
  grandTotal: z.number().int().nullable(),
});

const warningSchema = z.enum(["item_sum_mismatch", "grand_total_mismatch"]);

const extractResponseSchema = z.object({
  receipt: receiptSchema,
  warnings: z.array(warningSchema),
});

export interface ExtractResult {
  receipt: ExtractedReceipt;
  warnings: ExtractionWarning[];
}

export class ExtractApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ExtractApiError";
  }
}

export async function extractReceipt(image: Blob, signal?: AbortSignal): Promise<ExtractResult> {
  const body = new FormData();
  body.append("image", image, "receipt.jpg");

  let response: Response;
  try {
    response = await fetch("/api/extract", { method: "POST", body, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ExtractApiError(
      "network",
      "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
    );
  }

  if (!response.ok) {
    const payload = await safeJson(response);
    const code = readString(payload, ["error", "code"]) ?? "unknown";
    const serverMessage = readString(payload, ["error", "message"]) ?? "Terjadi kesalahan.";
    throw new ExtractApiError(code, errorMessage(code, serverMessage), readRetryAfter(response));
  }

  const parsed = extractResponseSchema.safeParse(await safeJson(response));
  if (!parsed.success) {
    throw new ExtractApiError(
      "unreadable_response",
      "Hasil bacaan tidak dikenali. Coba foto lain atau isi manual.",
    );
  }

  return { receipt: parsed.data.receipt, warnings: parsed.data.warnings };
}

function readRetryAfter(response: Response): number | undefined {
  const header = response.headers.get("retry-after");
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function readString(payload: unknown, path: [string, string]): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const outer = (payload as Record<string, unknown>)[path[0]];
  if (typeof outer !== "object" || outer === null) return null;
  const value = (outer as Record<string, unknown>)[path[1]];
  return typeof value === "string" ? value : null;
}