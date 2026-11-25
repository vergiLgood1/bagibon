import {
  EXTRACTION_JSON_SCHEMA,
  EXTRACTION_PROMPT_VERSION,
  EXTRACTION_SYSTEM_PROMPT,
  ExtractionError,
  normalizeExtraction,
} from "@/lib/extraction";
import { consume } from "@/lib/rate-limit";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 30;

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const AI_TIMEOUT_MS = 16_000;
// The provider rejects a deadline under 10 s, so the retry cannot go lower.
const AI_RETRY_TIMEOUT_MS = 10_000;
const MAX_AI_ATTEMPTS = 2;
const IP_LIMIT = 20;
const IP_WINDOW_MS = 60 * 60 * 1000;
const GLOBAL_LIMIT = readPositiveInt(
  process.env.GLOBAL_DAILY_EXTRACTION_CAP,
  500,
);
const GLOBAL_WINDOW_MS = 24 * 60 * 60 * 1000;
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) {
    return fail(413, "image_too_large", "The uploaded file is too large.");
  }

  const perIp = consume(`ip:${clientIp(request)}`, IP_LIMIT, IP_WINDOW_MS);
  if (!perIp.allowed) {
    return fail(429, "rate_limited", "Too many uploads. Try again later.", {
      "Retry-After": String(perIp.retryAfterSeconds),
    });
  }

  const global = consume("global", GLOBAL_LIMIT, GLOBAL_WINDOW_MS);
  if (!global.allowed) {
    return fail(
      429,
      "rate_limited",
      "Receipt reading is at capacity. Try again later.",
      {
        "Retry-After": String(global.retryAfterSeconds),
      },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "invalid_image", "Send the image as multipart form data.");
  }

  const file = form.get("image");
  if (!(file instanceof Blob) || file.size === 0) {
    return fail(400, "invalid_image", "Attach an image in the 'image' field.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return fail(
      413,
      "image_too_large",
      "Images must be 2 MB or smaller after compression.",
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageMimeType(bytes);
  if (!mimeType) {
    return fail(
      400,
      "invalid_image",
      "Only JPEG, PNG, or WebP images are supported.",
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fail(
      502,
      "ai_unavailable",
      "Receipt reading is temporarily unavailable.",
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const text = await generateWithRetry(ai, mimeType, bytes);

    if (!text) {
      return fail(502, "ai_unavailable", "Receipt reading returned no data.");
    }

    const normalized = normalizeExtraction(parseModelJson(text));
    if (!normalized.isReceipt) {
      return fail(
        422,
        "not_a_receipt",
        "We could not read a receipt in this image.",
      );
    }

    return Response.json({
      receipt: normalized.receipt,
      warnings: normalized.warnings,
      meta: {
        model: MODEL,
        promptVersion: EXTRACTION_PROMPT_VERSION,
        latencyMs: Date.now() - startedAt,
      },
    });
  } catch (error) {
    console.error("[extract] all attempts failed", describeError(error));

    if (error instanceof ExtractionError || error instanceof SyntaxError) {
      return fail(
        502,
        "ai_unavailable",
        "Receipt reading returned an unusable result.",
      );
    }
    if (isTimeout(error)) {
      return fail(
        504,
        "ai_timeout",
        "Receipt reading took too long. Try again.",
      );
    }
    return fail(
      502,
      "ai_unavailable",
      "Receipt reading is temporarily unavailable.",
    );
  }
}

function fail(
  status: number,
  code: string,
  message: string,
  headers: Record<string, string> = {},
): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * One retry absorbs transient provider failures such as 503 "high demand".
 * The first attempt gets a generous timeout for slow-but-working reads; the
 * retry gets a shorter one so both stay inside the route's 30 s budget. The
 * provider is never switched silently.
 */
async function generateWithRetry(
  ai: GoogleGenAI,
  mimeType: string,
  bytes: Uint8Array,
): Promise<string | undefined> {
  const parts = [
    {
      inlineData: {
        mimeType,
        data: Buffer.from(bytes).toString("base64"),
      },
    },
    { text: EXTRACTION_SYSTEM_PROMPT },
  ];

  for (let attempt = 1; attempt <= MAX_AI_ATTEMPTS; attempt += 1) {
    const timeout = attempt === 1 ? AI_TIMEOUT_MS : AI_RETRY_TIMEOUT_MS;
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: "user", parts }],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseJsonSchema: EXTRACTION_JSON_SCHEMA,
          // Extraction is a transcription task: skip reasoning tokens for latency.
          thinkingConfig: { thinkingBudget: 0 },
          httpOptions: { timeout },
        },
      });
      return response.text;
    } catch (error) {
      const isLastAttempt = attempt === MAX_AI_ATTEMPTS;
      console.error(
        `[extract] attempt ${attempt}/${MAX_AI_ATTEMPTS} failed after ${timeout} ms`,
        describeError(error),
      );
      if (isLastAttempt || !isTransient(error)) throw error;
    }
  }

  throw new Error("extract: retry loop exited without a result");
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

function detectImageMimeType(bytes: Uint8Array): string | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function parseModelJson(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(trimmed);
}

function describeError(error: unknown): { name: string; message: string } {
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: "UnknownError", message: String(error) };
}

function isTimeout(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { name?: string; message?: string; code?: string };
  return (
    candidate.name === "AbortError" ||
    candidate.name === "TimeoutError" ||
    candidate.code === "ETIMEDOUT" ||
    /timeout|deadline/i.test(candidate.message ?? "")
  );
}

const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);
const TRANSIENT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "UNAVAILABLE",
  "INTERNAL",
  "DEADLINE_EXCEEDED",
]);

/** Provider hiccups worth one more attempt; config and schema errors are not. */
function isTransient(error: unknown): boolean {
  if (isTimeout(error)) return true;
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { status?: number; code?: string | number; message?: string };
  if (TRANSIENT_STATUS.has(Number(candidate.status))) return true;
  if (TRANSIENT_CODES.has(String(candidate.code))) return true;
  return /unavailable|high demand|overloaded|internal error/i.test(
    candidate.message ?? "",
  );
}

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
