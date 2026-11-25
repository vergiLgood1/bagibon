import { formatRupiah } from "./money";
import { initials } from "./participants";
import type { Participant, Receipt, Rupiah, SplitResult } from "./types";

export const SUMMARY_TITLE = "bagibon — Bagi Bon";

export type SummaryLineKind = "item" | "tax" | "service" | "discount";

export interface SummaryLine {
  kind: SummaryLineKind;
  label: string;
  amount: Rupiah;
  /** True when the line reduces the total, so the text export can mark it. */
  negative: boolean;
}

export interface SummaryEntry {
  participantId: string;
  name: string;
  initials: string;
  lines: SummaryLine[];
  total: Rupiah;
}

export interface Summary {
  title: string;
  grandTotal: Rupiah;
  entries: SummaryEntry[];
  unassignedNames: string[];
  unassignedTotal: Rupiah;
  canShare: boolean;
  blockedReason: "no_participants" | "unassigned_items" | null;
}

export interface SummaryInput {
  participants: Participant[];
  receipt: Receipt;
  split: SplitResult;
}

/**
 * Builds the recap from computed state only: no model text, and nothing from
 * the receipt beyond the item names the user already reviewed.
 */
export function buildSummary({ participants, receipt, split }: SummaryInput): Summary {
  const participantsById = new Map(
    participants.map((participant) => [participant.id, participant]),
  );
  const itemsById = new Map(receipt.items.map((item) => [item.id, item]));
  const assigneeCount = countAssignees(split);
  // Rates describe the bill, so they are the same in every participant block.
  const taxRate = rateLabel(receipt.tax, split.itemsTotal);
  const serviceRate = rateLabel(receipt.serviceCharge, split.itemsTotal);

  const entries: SummaryEntry[] = split.perParticipant.map((share) => {
    const name = participantsById.get(share.participantId)?.name ?? "Tanpa nama";

    const lines: SummaryLine[] = share.items.map((entry) => {
      const item = itemsById.get(entry.itemId);
      const assignees = assigneeCount.get(entry.itemId) ?? 1;
      const suffix = assignees > 1 ? ` (dibagi ${assignees})` : "";
      return {
        kind: "item",
        label: `${item?.name || "Item"} x${item?.qty ?? 1}${suffix}`,
        amount: entry.share,
        negative: false,
      };
    });

    if (share.taxShare > 0) {
      lines.push({
        kind: "tax",
        label: `Pajak${taxRate}`,
        amount: share.taxShare,
        negative: false,
      });
    }
    if (share.serviceShare > 0) {
      lines.push({
        kind: "service",
        label: `Layanan${serviceRate}`,
        amount: share.serviceShare,
        negative: false,
      });
    }
    if (share.discountShare > 0) {
      lines.push({
        kind: "discount",
        label: "Diskon",
        amount: share.discountShare,
        negative: true,
      });
    }

    return {
      participantId: share.participantId,
      name,
      initials: initials(name),
      lines,
      total: share.total,
    };
  });

  const unassignedNames = split.unassignedItemIds.map((id) => itemsById.get(id)?.name || "Item");
  const blockedReason = blockingReason(participants.length, unassignedNames.length);

  return {
    title: SUMMARY_TITLE,
    grandTotal: split.grandTotal,
    entries,
    unassignedNames,
    unassignedTotal: split.unassignedTotal,
    canShare: blockedReason === null,
    blockedReason,
  };
}

/** WhatsApp plain text: `*bold*`, `•` bullets, one block per participant. */
export function summaryToText(summary: Summary): string {
  const blocks = [[`*${summary.title}*`, `Total: ${formatRupiah(summary.grandTotal)}`].join("\n")];

  for (const entry of summary.entries) {
    const lines = entry.lines.map(
      (line) => `• ${line.label} — ${signed(line.amount, line.negative)}`,
    );
    blocks.push([`*${entry.name}* — ${formatRupiah(entry.total)}`, ...lines].join("\n"));
  }

  if (summary.unassignedNames.length > 0) {
    const names = summary.unassignedNames.map((name) => `• ${name}`).join("\n");
    blocks.push(`*Belum dibagi* — ${formatRupiah(summary.unassignedTotal)}\n${names}`);
  }

  return blocks.join("\n\n");
}

export function blockedReasonMessage(reason: Summary["blockedReason"]): string {
  if (reason === "no_participants") return "Tambahkan peserta dulu sebelum membagikan.";
  if (reason === "unassigned_items") return "Masih ada item yang belum di-assign.";
  return "";
}

function signed(amount: Rupiah, negative: boolean): string {
  return negative ? `- ${formatRupiah(amount)}` : formatRupiah(amount);
}

function blockingReason(
  participantCount: number,
  unassignedCount: number,
): Summary["blockedReason"] {
  if (participantCount === 0) return "no_participants";
  if (unassignedCount > 0) return "unassigned_items";
  return null;
}

function countAssignees(split: SplitResult): Map<string, number> {
  const counts = new Map<string, number>();
  for (const share of split.perParticipant) {
    for (const entry of share.items) {
      counts.set(entry.itemId, (counts.get(entry.itemId) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * Effective rate, derived for display only. Money is never computed from a
 * percentage, so a rounded rate cannot shift a single rupiah.
 */
function rateLabel(part: Rupiah, whole: Rupiah): string {
  if (whole <= 0 || part <= 0) return "";
  const percent = (part / whole) * 100;
  if (percent < 0.5) return "";
  return ` (${trimDecimal(percent)})`;
}

function trimDecimal(value: number): string {
  const fixed = value.toFixed(1);
  return `${fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed}%`;
}
