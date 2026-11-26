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
    <section className="nota-sheet p-4">
      <div className="nota-head">
        <h2 className="nota-title">Peserta</h2>
        <span className="nota-meta">
          {participants.length}/{MAX_PARTICIPANTS}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink/70">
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
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={full} className="btn-primary">
          <UserPlus aria-hidden className="h-4 w-4" />
          Tambah
        </button>
      </form>

      {error ? (
        <p id="participant-error" role="alert" className="mt-2 text-sm text-strike">
          {error}
        </p>
      ) : null}

      {participants.length === 0 ? (
        <p className="mt-4 text-sm text-ink/70">
          Belum ada peserta. Tambahkan minimal satu orang untuk mulai membagi.
        </p>
      ) : (
        <ul className="mt-2">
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
    <li className="border-b border-dashed border-rule py-1">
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
          className="field field-plain min-w-0 flex-1 font-medium"
        />
        <span className="shrink-0 font-mono text-[11px] text-ink/70">
          {assignedItems > 0 ? `${assignedItems} item` : "belum"}
        </span>
        <button
          type="button"
          onClick={() => onRemove(participant.id)}
          aria-label={`Hapus ${participant.name}`}
          className="shrink-0 p-2 text-strike transition hover:bg-strike-soft"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>

      {invalid ? (
        <p className="px-2 pb-1 text-xs text-strike">{NAME_PROBLEM_MESSAGES[problem]}</p>
      ) : null}
    </li>
  );
}

function countAssignedItems(assignments: Assignments, participantId: string): number {
  return Object.values(assignments).filter((ids) => ids.includes(participantId)).length;
}
