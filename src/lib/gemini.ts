import { GoogleGenAI } from "@google/genai";
import { EXTRACTION_JSON_SCHEMA, EXTRACTION_SYSTEM_PROMPT } from "./extraction";

export const AI_TIMEOUT_MS = 16_000;
// The provider rejects a deadline under 10 s, so the retry cannot go lower.
export const AI_RETRY_TIMEOUT_MS = 10_000;
export const MAX_AI_ATTEMPTS = 2;

/** Model used for extraction; overridable so the eval can pin a version. */
export function extractionModel(): string {
  return process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";
}

export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

export interface GenerationOutcome {
  text: string | undefined;
  /** Wall time of the attempt that produced the result. */
  latencyMs: number;
  promptTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  /** 1 when the first attempt worked; 2 when a retry was needed. */
  attempts: number;
}

/**
 * One retry absorbs transient provider failures such as 503 "high demand".
 * The first attempt gets a generous timeout for slow-but-working reads; the
 * retry gets a shorter one so both stay inside the route's 30 s budget. The
 * provider is never switched silently.
 */
export async function generateReceiptText(
  ai: GoogleGenAI,
  model: string,
  mimeType: string,
  bytes: Uint8Array,
): Promise<GenerationOutcome> {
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
    const startedAt = Date.now();
    try {
      const response = await ai.models.generateContent({
        model,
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
      const usage = response.usageMetadata;
      return {
        text: response.text,
        latencyMs: Date.now() - startedAt,
        promptTokens: usage?.promptTokenCount ?? null,
        outputTokens: usage?.candidatesTokenCount ?? null,
        totalTokens: usage?.totalTokenCount ?? null,
        attempts: attempt,
      };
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

/** Strips an optional markdown fence before parsing model JSON. */
export function parseModelJson(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(trimmed);
}

export function describeError(error: unknown): { name: string; message: string } {
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: "UnknownError", message: String(error) };
}

export function isTimeout(error: unknown): boolean {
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
export function isTransient(error: unknown): boolean {
  if (isTimeout(error)) return true;
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { status?: number; code?: string | number; message?: string };
  if (TRANSIENT_STATUS.has(Number(candidate.status))) return true;
  if (TRANSIENT_CODES.has(String(candidate.code))) return true;
  return /unavailable|high demand|overloaded|internal error/i.test(
    candidate.message ?? "",
  );
}
