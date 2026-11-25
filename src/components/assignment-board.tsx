"use client";

import { useState } from "react";
import { AlertTriangle, Users } from "lucide-react";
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
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <header className="flex items-start gap-2">
        <Users aria-hidden className="mt-1 h-5 w-5 shrink-0 text-zinc-500" />
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Bagi item</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Pilih siapa saja yang menikmati tiap item. Item yang dibagi beberapa orang akan dibagi rata.
          </p>
        </div>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {participants.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Tambahkan peserta dulu, lalu tentukan item milik siapa.
        </p>
      ) : items.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Belum ada item untuk dibagi.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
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
      className={`rounded-xl border p-3 ${
        unassigned
          ? "border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/20"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 flex-wrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
          {item.name || "Item tanpa nama"}
          {item.qty > 1 ? <span className="text-zinc-500"> x{item.qty}</span> : null}
        </p>
        <p className="shrink-0 text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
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
              className={`max-w-[9rem] truncate rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                selected
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900"
                  : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
              }`}
            >
              {participant.name}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onSetAssignees(allAssigned ? [] : participants.map((p) => p.id))}
          className="rounded-full border border-dashed border-zinc-400 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-400 dark:hover:bg-zinc-900"
        >
          {allAssigned ? "Kosongkan" : "Semua"}
        </button>
      </div>

      {unassigned ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
          Belum di-assign
        </p>
      ) : null}
    </li>
  );
}
