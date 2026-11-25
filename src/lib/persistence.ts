import { z } from "zod";
import type { SessionState } from "./session";
import type { Assignments, Participant, Receipt } from "./types";

export const SESSION_STORAGE_KEY = "bagibon.session.v1";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
/** Sessions stamped slightly in the future are kept: tab clocks can disagree. */
const CLOCK_SKEW_MS = 60 * 1000;

const itemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  qty: z.number().int().positive(),
  unitPrice: z.number().int().nullable(),
  totalPrice: z.number().int().nonnegative(),
});

const receiptSchema = z.object({
  merchant: z.string().nullable(),
  items: z.array(itemSchema),
  tax: z.number().int().nonnegative(),
  serviceCharge: z.number().int().nonnegative(),
  discount: z.number().int().nonnegative(),
  extractedGrandTotal: z.number().int().nonnegative().nullable(),
});

const participantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

const storedSchema = z.object({
  receipt: receiptSchema,
  participants: z.array(participantSchema),
  assignments: z.record(z.string(), z.array(z.string().min(1))),
  savedAt: z.number().int(),
});

export interface StoredSession {
  receipt: Receipt;
  participants: Participant[];
  assignments: Assignments;
  savedAt: number;
}

/** Serializes the parts worth keeping, or null when the session is not ready. */
export function encodeSession(state: SessionState, now: number): string | null {
  if (state.status !== "ready") return null;

  const payload: StoredSession = {
    receipt: state.receipt,
    participants: state.participants,
    assignments: state.assignments,
    savedAt: now,
  };
  return JSON.stringify(payload);
}

/**
 * Parses a stored session. Anything expired, malformed, or internally
 * inconsistent is discarded without a message: the user just starts over.
 */
export function decodeSession(raw: string | null, now: number): StoredSession | null {
  if (raw === null) return null;

  const json = parseJson(raw);
  const parsed = storedSchema.safeParse(json);
  if (!parsed.success) return null;

  const session = parsed.data;
  if (!isFresh(session.savedAt, now)) return null;
  if (!isConsistent(session)) return null;

  return session;
}

export function readStoredSession(now: number): StoredSession | null {
  try {
    return decodeSession(window.localStorage.getItem(SESSION_STORAGE_KEY), now);
  } catch {
    // Storage can be unavailable in private modes; a lost session is not fatal.
    return null;
  }
}

export function writeStoredSession(state: SessionState, now: number): void {
  try {
    const raw = encodeSession(state, now);
    if (raw === null) window.localStorage.removeItem(SESSION_STORAGE_KEY);
    else window.localStorage.setItem(SESSION_STORAGE_KEY, raw);
  } catch {
    // Quota or privacy restrictions: the app keeps working without persistence.
  }
}

export function clearStoredSession(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isFresh(savedAt: number, now: number): boolean {
  const age = now - savedAt;
  return age <= SESSION_TTL_MS && age >= -CLOCK_SKEW_MS;
}

/**
 * Guards the references the reducer needs: assignments must point at items and
 * participants that exist, and participant names must stay unique.
 */
function isConsistent(session: StoredSession): boolean {
  const itemIds = new Set(session.receipt.items.map((item) => item.id));
  const participantIds = new Set(session.participants.map((participant) => participant.id));

  if (itemIds.size !== session.receipt.items.length) return false;
  if (participantIds.size !== session.participants.length) return false;

  const names = session.participants.map((participant) => participant.name.toLowerCase());
  if (new Set(names).size !== names.length) return false;

  for (const [itemId, assignees] of Object.entries(session.assignments)) {
    if (!itemIds.has(itemId)) return false;
    if (assignees.length === 0) return false;
    if (new Set(assignees).size !== assignees.length) return false;
    if (assignees.some((participantId) => !participantIds.has(participantId))) return false;
  }

  return true;
}
