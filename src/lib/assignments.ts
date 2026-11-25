import type { Assignments } from "./types";

/** Adds or removes one participant from an item, dropping the key when empty. */
export function toggleAssignee(
  assignments: Assignments,
  itemId: string,
  participantId: string,
): Assignments {
  const current = assignments[itemId] ?? [];
  const next = current.includes(participantId)
    ? current.filter((id) => id !== participantId)
    : [...current, participantId];
  return withAssignees(assignments, itemId, next);
}

export function setItemAssignees(
  assignments: Assignments,
  itemId: string,
  participantIds: string[],
): Assignments {
  return withAssignees(assignments, itemId, participantIds);
}

/** Drops a participant from every item, used when they are removed. */
export function dropParticipant(assignments: Assignments, participantId: string): Assignments {
  const next: Assignments = {};
  for (const [itemId, ids] of Object.entries(assignments)) {
    const kept = ids.filter((id) => id !== participantId);
    if (kept.length > 0) next[itemId] = kept;
  }
  return next;
}

/** Drops assignments for deleted items so stale keys cannot linger. */
export function dropItems(assignments: Assignments, itemIds: string[]): Assignments {
  const removed = new Set(itemIds);
  const next: Assignments = {};
  for (const [itemId, ids] of Object.entries(assignments)) {
    if (!removed.has(itemId) && ids.length > 0) next[itemId] = ids;
  }
  return next;
}

export function assigneeIds(assignments: Assignments, itemId: string): string[] {
  return assignments[itemId] ?? [];
}

function withAssignees(
  assignments: Assignments,
  itemId: string,
  participantIds: string[],
): Assignments {
  const next = { ...assignments };
  if (participantIds.length === 0) delete next[itemId];
  else next[itemId] = participantIds;
  return next;
}
