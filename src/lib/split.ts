import type {
  Assignments,
  Participant,
  ParticipantShare,
  ReceiptItem,
  Rupiah,
  SplitResult,
  SplitWarningCode,
} from "./types";

export const UNASSIGNED_BUCKET = "__unassigned__";

export interface SplitInput {
  items: ReceiptItem[];
  tax: Rupiah;
  serviceCharge: Rupiah;
  discount: Rupiah;
  participants: Participant[];
  assignments: Assignments;
}

export function allocate(amount: Rupiah, count: number): Rupiah[] {
  assertAmount(amount, "amount");
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("count must be a positive integer");
  }

  const base = Math.floor(amount / count);
  const remainder = amount - base * count;

  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/**
 * Largest-remainder allocation: returns integers that sum exactly to `amount`
 * and follow `weights` as closely as possible.
 */
export function allocatePool(amount: Rupiah, weights: number[]): Rupiah[] {
  assertAmount(amount, "amount");
  if (weights.length === 0) return [];

  const floors = weights.map((weight) => Math.floor(amount * weight));
  const result = [...floors];
  let leftover = amount - floors.reduce((sum, value) => sum + value, 0);

  const order = weights
    .map((weight, index) => ({
      index,
      fraction: amount * weight - Math.floor(amount * weight),
    }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  for (const { index } of order) {
    if (leftover <= 0) break;
    result[index] += 1;
    leftover -= 1;
  }

  return result;
}

/**
 * Allocates a discount so that no bucket is discounted below zero. Any rupiah
 * that cannot be applied to a bucket is moved to buckets with headroom.
 */
export function allocateDiscount(amount: Rupiah, preTotals: Rupiah[]): Rupiah[] {
  assertAmount(amount, "amount");
  if (preTotals.length === 0) return [];

  const total = preTotals.reduce((sum, value) => sum + value, 0);
  const weights = preTotals.map((value) => (total > 0 ? value / total : 1 / preTotals.length));

  const result = allocatePool(amount, weights).map((share, index) =>
    Math.min(share, preTotals[index]),
  );
  let deficit = amount - result.reduce((sum, value) => sum + value, 0);

  while (deficit > 0) {
    const candidates = result
      .map((share, index) => ({ index, headroom: preTotals[index] - share }))
      .filter((candidate) => candidate.headroom > 0)
      .sort((a, b) => b.headroom - a.headroom || a.index - b.index);

    if (candidates.length === 0) break;

    for (const candidate of candidates) {
      if (deficit === 0) break;
      result[candidate.index] += 1;
      deficit -= 1;
    }
  }

  return result;
}

/**
 * Splits a bill proportionally. Unassigned items are tracked as their own
 * bucket so that participant totals plus `unassignedTotal` always equal
 * `grandTotal` exactly.
 */
export function splitBill(input: SplitInput): SplitResult {
  const { items, tax, serviceCharge, participants, discount, assignments } = input;

  assertAmount(tax, "tax");
  assertAmount(serviceCharge, "serviceCharge");
  assertAmount(discount, "discount");
  for (const item of items) {
    assertAmount(item.totalPrice, `item ${item.id} totalPrice`);
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      throw new RangeError(`item ${item.id} qty must be a positive integer`);
    }
  }

  const warnings: SplitWarningCode[] = [];
  if (participants.length === 0) warnings.push("no_participants");

  const itemsTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const participantIds = new Set(participants.map((participant) => participant.id));

  const base = new Map<string, Rupiah>();
  for (const participant of participants) base.set(participant.id, 0);
  base.set(UNASSIGNED_BUCKET, 0);

  const itemShares = new Map<string, ParticipantShare["items"]>();
  for (const participant of participants) itemShares.set(participant.id, []);

  const unassignedItemIds: string[] = [];

  for (const item of items) {
    const assignees = [...new Set(assignments[item.id] ?? [])].filter((id) =>
      participantIds.has(id),
    );

    if (assignees.length === 0) {
      unassignedItemIds.push(item.id);
      base.set(UNASSIGNED_BUCKET, base.get(UNASSIGNED_BUCKET)! + item.totalPrice);
      continue;
    }

    const shares = allocate(item.totalPrice, assignees.length);
    assignees.forEach((id, index) => {
      base.set(id, base.get(id)! + shares[index]);
      itemShares.get(id)!.push({ itemId: item.id, share: shares[index] });
    });
  }

  if (unassignedItemIds.length > 0) warnings.push("unassigned_items");

  const appliedDiscount = Math.min(discount, itemsTotal + tax + serviceCharge);
  if (appliedDiscount !== discount) warnings.push("discount_exceeds_total");

  const bucketIds = [...participants.map((participant) => participant.id), UNASSIGNED_BUCKET];
  const weights = bucketIds.map((id) =>
    itemsTotal > 0 ? base.get(id)! / itemsTotal : 1 / bucketIds.length,
  );

  const taxPool = allocatePool(tax, weights);
  const servicePool = allocatePool(serviceCharge, weights);
  const preTotals = bucketIds.map(
    (_, index) => base.get(bucketIds[index])! + taxPool[index] + servicePool[index],
  );
  const discountPool = allocateDiscount(appliedDiscount, preTotals);
  const bucketIndex = new Map(bucketIds.map((id, index) => [id, index]));

  const perParticipant: ParticipantShare[] = participants.map((participant) => {
    const index = bucketIndex.get(participant.id)!;
    const itemSubtotal = base.get(participant.id)!;
    const taxShare = taxPool[index];
    const serviceShare = servicePool[index];
    const discountShare = discountPool[index];

    return {
      participantId: participant.id,
      itemSubtotal,
      taxShare,
      serviceShare,
      discountShare,
      total: preTotals[index] - discountShare,
      items: itemShares.get(participant.id)!,
    };
  });

  const unassignedIndex = bucketIndex.get(UNASSIGNED_BUCKET)!;
  const unassignedTotal = preTotals[unassignedIndex] - discountPool[unassignedIndex];

  return {
    perParticipant,
    unassignedItemIds,
    unassignedTotal,
    itemsTotal,
    appliedDiscount,
    grandTotal: itemsTotal + tax + serviceCharge - appliedDiscount,
    warnings,
  };
}

function assertAmount(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer rupiah amount`);
  }
}