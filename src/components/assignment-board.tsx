"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { formatRupiah } from "@/lib/money";
import type { Assignments, Participant, ReceiptItem } from "@/lib/types";

interface AssignmentBoardProps {
  items: ReceiptItem[];
  participants: Participant[];
  assignments: Assignments;
  unassignedItemIds: string[];
  onToggle: (itemId: string, participantId: string) => void;
  onSetAssignees: (itemId: string, participantIds: string[]) => void;
}

export function AssignmentBoard({
  items,
  participants,
  assignments,
  unassignedItemIds,
  onToggle,
  onSetAssignees,
}: AssignmentBoardProps) {
  const unassigned = new Set(unassignedItemIds);
  /** Spoken confirmation, since the chips only report their own pressed state. */
  const [announcement, setAnnouncement] = useState("");

  function toggle(item: ReceiptItem, participant: Participant) {
    const wasAssigned = (assignments[item.id] ?? []).includes(participant.id);
    onToggle(item.id, participant.id);
    setAnnouncement(
      `${item.name || "Item"}: ${participant.name} ${wasAssigned ? "dihapus" : "dibagi"}.`,
    );
  }

  function setAssignees(item: ReceiptItem, participantIds: string[]) {
    onSetAssignees(item.id, participantIds);
    setAnnouncement(
      participantIds.length === 0
        ? `${item.name || "Item"}: pembagian dikosongkan.`
        : `${item.name || "Item"}: dibagi ke ${participantIds.length} peserta.`,
    );
  }

  return (
    <section className="nota-sheet p-4">
      <div className="nota-head">
        <h2 className="nota-title">Bagi item</h2>
        <span className="nota-meta">{items.length} item</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink/70">
        Pilih siapa saja yang menikmati tiap item. Item yang dibagi beberapa orang akan dibagi
        rata.
      </p>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {participants.length === 0 ? (
        <p className="mt-4 text-sm text-ink/70">
          Tambahkan peserta dulu, lalu tentukan item milik siapa.
        </p>
      ) : items.length === 0 ? (
        <p className="mt-4 text-sm text-ink/70">Belum ada item untuk dibagi.</p>
      ) : (
        <ul className="mt-2">
          {items.map((item) => (
            <ItemAssignment
              key={item.id}
              item={item}
              participants={participants}
              assignees={assignments[item.id] ?? []}
              unassigned={unassigned.has(item.id)}
              onToggle={(participant) => toggle(item, participant)}
              onSetAssignees={(ids) => setAssignees(item, ids)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface ItemAssignmentProps {
  item: ReceiptItem;
  participants: Participant[];
  assignees: string[];
  unassigned: boolean;
  onToggle: (participant: Participant) => void;
  onSetAssignees: (participantIds: string[]) => void;
}

function ItemAssignment({
  item,
  participants,
  assignees,
  unassigned,
  onToggle,
  onSetAssignees,
}: ItemAssignmentProps) {
  const allAssigned =
    participants.length > 0 && participants.every((participant) => assignees.includes(participant.id));

  return (
    <li
      className={`py-3 ${
        unassigned
          ? "border border-strike bg-strike-soft/60 px-3"
          : "border-b border-dotted border-rule"
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-ink">
          {item.name || "Item tanpa nama"}
          {item.qty > 1 ? <span className="text-ink/70"> x{item.qty}</span> : null}
        </p>
        <p className="shrink-0 font-mono tabular-nums text-ink">
          {formatRupiah(item.totalPrice)}
        </p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {participants.map((participant) => {
          const selected = assignees.includes(participant.id);
          return (
            <button
              key={participant.id}
              type="button"
              onClick={() => onToggle(participant)}
              aria-pressed={selected}
              className={`max-w-[9rem] truncate border px-3 py-1.5 text-xs font-medium transition ${
                selected
                  ? "border-carbon bg-carbon text-paper"
                  : "border-rule text-ink hover:bg-[#efe8da]"
              }`}
            >
              {participant.name}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onSetAssignees(allAssigned ? [] : participants.map((p) => p.id))}
          className="border border-dashed border-ink/40 px-3 py-1.5 text-xs text-ink/70 transition hover:bg-[#efe8da]"
        >
          {allAssigned ? "Kosongkan" : "Semua"}
        </button>
      </div>

      {unassigned ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-strike">
          <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
          Belum di-assign
        </p>
      ) : null}
    </li>
  );
}
