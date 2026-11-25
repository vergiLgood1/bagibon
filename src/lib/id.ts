/** Client-side identifiers for items, participants, and other transient state. */
export function createId(): string {
  return globalThis.crypto.randomUUID();
}
