"use client";

import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { NAME_PROBLEM_MESSAGES } from "@/lib/messages";
import { MAX_PARTICIPANTS, nameProblem } from "@/lib/participants";
import type { Assignments, Participant } from "@/lib/types";

interface ParticipantsPanelProps {
  participants: Participant[];
  assignments: Assignments;
  onAdd: (name: string) => void;
  onRename: (id: string, raw: string) => void;
  onRemove: (id: string) => void;
}

export function ParticipantsPanel({
  participants,
  assignments,
  onAdd,
  onRename,
  onRemove,
}: ParticipantsPanelProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const full = participants.length >= MAX_PARTICIPANTS;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (full) return;

    const problem = nameProblem(draft, participants);
    if (problem !== null) {
      setError(NAME_PROBLEM_MESSAGES[problem]);
      return;
    }

    onAdd(draft);
    setDraft("");
    setError(null);
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Peserta</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Nama hanya tersimpan di perangkatmu, tidak dikirim ke server.
      </p>

      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) setError(null);
          }}
          placeholder={full ? `Maksimal ${MAX_PARTICIPANTS} peserta` : "Nama peserta"}
          disabled={full}
          aria-invalid={error !== null}
          aria-describedby={error ? "participant-error" : undefined}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-100"
        />
        <button
          type="submit"
          disabled={full}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <UserPlus aria-hidden className="h-4 w-4" />
          Tambah
        </button>
      </form>

      {error ? (
        <p id="participant-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {participants.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Belum ada peserta. Tambahkan minimal satu orang untuk mulai membagi.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {participants.map((participant) => (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              participants={participants}
              assignedItems={countAssignedItems(assignments, participant.id)}
              onRename={onRename}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface ParticipantRowProps {
  participant: Participant;
  participants: Participant[];
  assignedItems: number;
  onRename: (id: string, raw: string) => void;
  onRemove: (id: string) => void;
}

/**
 * The draft is local so the field can be cleared while typing. The committed
 * name only changes on blur or Enter, after the same checks the add form uses.
 */
function ParticipantRow({
  participant,
  participants,
  assignedItems,
  onRename,
  onRemove,
}: ParticipantRowProps) {
  const [draft, setDraft] = useState(participant.name);
  const [editing, setEditing] = useState(false);

  const problem = nameProblem(draft, participants, participant.id);
  const invalid = editing && problem !== null;

  function commit() {
    setEditing(false);
    if (problem !== null) {
      setDraft(participant.name);
      return;
    }
    if (draft !== participant.name) onRename(participant.id, draft);
  }

  return (
    <li className="rounded-xl border border-zinc-200 p-2 dark:border-zinc-800">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={editing ? draft : participant.name}
          onFocus={() => {
            setDraft(participant.name);
            setEditing(true);
          }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              setDraft(participant.name);
              setEditing(false);
              event.currentTarget.blur();
            }
          }}
          aria-label="Nama peserta"
          aria-invalid={invalid}
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-2 text-base text-zinc-900 outline-none hover:border-zinc-300 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:text-zinc-50 dark:hover:border-zinc-700 dark:focus:border-zinc-100"
        />
        <span className="shrink-0 text-xs text-zinc-500">
          {assignedItems > 0 ? `${assignedItems} item` : "belum"}
        </span>
        <button
          type="button"
          onClick={() => onRemove(participant.id)}
          aria-label={`Hapus ${participant.name}`}
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>

      {invalid ? (
        <p className="px-2 pb-1 text-xs text-red-600 dark:text-red-400">
          {NAME_PROBLEM_MESSAGES[problem]}
        </p>
      ) : null}
    </li>
  );
}

function countAssignedItems(assignments: Assignments, participantId: string): number {
  return Object.values(assignments).filter((ids) => ids.includes(participantId)).length;
}
