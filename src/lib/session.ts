import { dropItems, dropParticipant, setItemAssignees, toggleAssignee } from "./assignments";
import type { ExtractionWarning } from "./extraction";
import type { NameProblem } from "./participants";
import {
  MAX_PARTICIPANTS,
  createParticipant,
  nameProblem,
  normalizeName,
  removeParticipant,
  renameParticipant,
} from "./participants";
import { parseRupiah } from "./money";
import {
  applyItemEdit,
  createItem,
  parseQuantity,
  receiptGrandTotal,
  receiptSubtotal,
} from "./receipt";
import { splitBill, type SplitInput } from "./split";
import { buildSummary, type Summary } from "./summary";
import type { Assignments, Participant, Receipt, Rupiah, SplitResult } from "./types";

export interface ExtractionFailure {
  code: string;
  message: string;
  retryAfterSeconds?: number;
}

interface SessionBase {
  previewUrl: string | null;
}

export interface IdleSession extends SessionBase {
  status: "idle";
  previewUrl: null;
  receipt: null;
  participants: [];
  assignments: Record<string, never>;
  warnings: [];
  error: null;
}

export interface ProcessingSession extends SessionBase {
  status: "processing";
  previewUrl: string;
  receipt: null;
  participants: [];
  assignments: Record<string, never>;
  warnings: [];
  error: null;
}

export interface ErrorSession extends SessionBase {
  status: "error";
  receipt: null;
  participants: [];
  assignments: Record<string, never>;
  warnings: [];
  error: ExtractionFailure;
}

export interface ReadySession extends SessionBase {
  status: "ready";
  receipt: Receipt;
  participants: Participant[];
  assignments: Assignments;
  warnings: ExtractionWarning[];
  error: null;
}

export type SessionState = IdleSession | ProcessingSession | ErrorSession | ReadySession;
export type SessionStatus = SessionState["status"];

export type SessionAction =
  | { type: "processing"; previewUrl: string }
  | { type: "preview"; previewUrl: string }
  | { type: "extracted"; receipt: Receipt; warnings: ExtractionWarning[] }
  | { type: "restore"; receipt: Receipt; participants: Participant[]; assignments: Assignments }
  | { type: "failed"; error: ExtractionFailure }
  | { type: "reset" }
  | { type: "updateItemName"; id: string; raw: string }
  | { type: "updateItemNumber"; id: string; field: "qty" | "unitPrice" | "totalPrice"; raw: string }
  | { type: "addItem" }
  | { type: "removeItem"; id: string }
  | { type: "updateCost"; field: "tax" | "serviceCharge" | "discount"; raw: string }
  | { type: "addParticipant"; name: string }
  | { type: "renameParticipant"; id: string; raw: string }
  | { type: "removeParticipant"; id: string }
  | { type: "toggleAssignment"; itemId: string; participantId: string }
  | { type: "setItemAssignees"; itemId: string; participantIds: string[] }
  | { type: "dismissWarning"; warning: ExtractionWarning };

export const initialSession: IdleSession = {
  status: "idle",
  previewUrl: null,
  receipt: null,
  participants: [],
  assignments: {},
  warnings: [],
  error: null,
};

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "processing":
      return {
        status: "processing",
        previewUrl: action.previewUrl,
        receipt: null,
        participants: [],
        assignments: {},
        warnings: [],
        error: null,
      };

    // Compression swaps the full-size picture for the downscaled one.
    case "preview":
      if (state.status !== "processing") return state;
      return { ...state, previewUrl: action.previewUrl };

    case "extracted":
      return {
        status: "ready",
        previewUrl: state.status === "processing" ? state.previewUrl : null,
        receipt: action.receipt,
        participants: [],
        assignments: {},
        warnings: action.warnings,
        error: null,
      };

    // A restored session has no image: the receipt picture is never persisted.
    case "restore":
      return {
        status: "ready",
        previewUrl: null,
        receipt: action.receipt,
        participants: action.participants,
        assignments: action.assignments,
        warnings: [],
        error: null,
      };

    case "failed":
      return {
        status: "error",
        previewUrl: state.status === "processing" ? state.previewUrl : null,
        receipt: null,
        participants: [],
        assignments: {},
        warnings: [],
        error: action.error,
      };

    case "reset":
      return initialSession;

    case "updateItemName":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: {
          ...ready.receipt,
          items: ready.receipt.items.map((item) =>
            item.id === action.id ? { ...item, name: action.raw } : item,
          ),
        },
      }));

    case "updateItemNumber":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: {
          ...ready.receipt,
          items: ready.receipt.items.map((item) => {
            if (item.id !== action.id) return item;
            if (action.field === "qty") {
              return applyItemEdit(item, "qty", parseQuantity(action.raw, item.qty));
            }
            return applyItemEdit(item, action.field, parseRupiah(action.raw) ?? 0);
          }),
        },
      }));

    case "addItem":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: { ...ready.receipt, items: [...ready.receipt.items, createItem()] },
      }));

    case "removeItem":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: {
          ...ready.receipt,
          items: ready.receipt.items.filter((item) => item.id !== action.id),
        },
        assignments: dropItems(ready.assignments, [action.id]),
      }));

    case "updateCost":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: { ...ready.receipt, [action.field]: parseRupiah(action.raw) ?? 0 },
      }));

    case "addParticipant":
      return updateReady(state, (ready) => {
        if (nameProblem(action.name, ready.participants) !== null) return ready;
        if (ready.participants.length >= MAX_PARTICIPANTS) return ready;
        return {
          ...ready,
          participants: [...ready.participants, createParticipant(action.name)],
        };
      });

    case "renameParticipant":
      return updateReady(state, (ready) => {
        if (nameProblem(action.raw, ready.participants, action.id) !== null) return ready;
        return { ...ready, participants: renameParticipant(ready.participants, action.id, action.raw) };
      });

    case "removeParticipant":
      return updateReady(state, (ready) => ({
        ...ready,
        participants: removeParticipant(ready.participants, action.id),
        assignments: dropParticipant(ready.assignments, action.id),
      }));

    case "toggleAssignment":
      return updateReady(state, (ready) => ({
        ...ready,
        assignments: toggleAssignee(ready.assignments, action.itemId, action.participantId),
      }));

    case "setItemAssignees":
      return updateReady(state, (ready) => ({
        ...ready,
        assignments: setItemAssignees(ready.assignments, action.itemId, action.participantIds),
      }));

    case "dismissWarning":
      return updateReady(state, (ready) => ({
        ...ready,
        warnings: ready.warnings.filter((warning) => warning !== action.warning),
      }));

    default:
      return state;
  }
}

export interface SessionTotals {
  subtotal: Rupiah;
  grandTotal: Rupiah;
  /** Total as printed on the receipt, when the model read one. */
  extractedGrandTotal: Rupiah | null;
  grandTotalMismatch: boolean;
}

export function sessionTotals(state: ReadySession): SessionTotals {
  const subtotal = receiptSubtotal(state.receipt);
  const grandTotal = receiptGrandTotal(state.receipt);
  const extractedGrandTotal = state.receipt.extractedGrandTotal;

  return {
    subtotal,
    grandTotal,
    extractedGrandTotal,
    grandTotalMismatch: extractedGrandTotal !== null && extractedGrandTotal !== grandTotal,
  };
}

export function sessionSplit(state: ReadySession): SplitResult {
  return splitBill(splitInput(state));
}

export function sessionSummary(state: ReadySession): Summary {
  return buildSummary({
    participants: state.participants,
    receipt: state.receipt,
    split: sessionSplit(state),
  });
}

export interface SessionView {
  totals: SessionTotals;
  split: SplitResult;
  summary: Summary;
}

/** Everything the ready screen shows, computed once per state change. */
export function sessionView(state: SessionState): SessionView | null {
  if (state.status !== "ready") return null;

  const split = sessionSplit(state);
  return {
    totals: sessionTotals(state),
    split,
    summary: buildSummary({
      participants: state.participants,
      receipt: state.receipt,
      split,
    }),
  };
}

/** Why a new participant name cannot be used, for inline form feedback. */
export function participantNameProblem(state: ReadySession, raw: string): NameProblem | null {
  return nameProblem(raw, state.participants);
}

export function normalizedName(raw: string): string {
  return normalizeName(raw);
}

function splitInput(state: ReadySession): SplitInput {
  return {
    items: state.receipt.items,
    tax: state.receipt.tax,
    serviceCharge: state.receipt.serviceCharge,
    discount: state.receipt.discount,
    participants: state.participants,
    assignments: state.assignments,
  };
}

function updateReady(
  state: SessionState,
  update: (ready: ReadySession) => ReadySession,
): SessionState {
  if (state.status !== "ready") return state;
  return update(state);
}
