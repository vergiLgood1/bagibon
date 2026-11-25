import { createId } from "./id";
import type { Participant } from "./types";

export const MAX_PARTICIPANTS = 20;
export const MAX_NAME_LENGTH = 40;

export type NameProblem = "empty" | "too_long" | "duplicate" | "limit";

/** Trims and collapses runs of whitespace so " Andi  Budi " reads as one name. */
export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function createParticipant(raw: string): Participant {
  return { id: createId(), name: normalizeName(raw) };
}

/**
 * Why a name cannot be used, or `null` when it is fine. Pass `selfId` when
 * renaming so a participant does not collide with itself.
 */
export function nameProblem(
  raw: string,
  participants: Participant[],
  selfId?: string,
): NameProblem | null {
  const name = normalizeName(raw);
  if (name === "") return "empty";
  if (name.length > MAX_NAME_LENGTH) return "too_long";

  const others = participants.filter((participant) => participant.id !== selfId);
  const lower = name.toLowerCase();
  if (others.some((participant) => participant.name.toLowerCase() === lower)) {
    return "duplicate";
  }
  if (selfId === undefined && others.length >= MAX_PARTICIPANTS) return "limit";

  return null;
}

/** Up to two characters for the assignment chips. */
export function initials(name: string): string {
  const words = normalizeName(name).split(" ").filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function renameParticipant(
  participants: Participant[],
  id: string,
  raw: string,
): Participant[] {
  const name = normalizeName(raw);
  return participants.map((participant) =>
    participant.id === id ? { ...participant, name } : participant,
  );
}

/** Removes the participant and keeps chip state in sync (see assignments.ts). */
export function removeParticipant(participants: Participant[], id: string): Participant[] {
  return participants.filter((participant) => participant.id !== id);
}
