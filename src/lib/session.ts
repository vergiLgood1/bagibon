import type { ExtractionWarning } from "./extraction";
import { parseRupiah } from "./money";
import {
  applyItemEdit,
  createItem,
  parseQuantity,
  receiptGrandTotal,
  receiptSubtotal,
} from "./receipt";
import type { Receipt, Rupiah } from "./types";

export interface ExtractionFailure {
  code: string;
  message: string;
  retryAfterSeconds?: number;
}

export interface IdleSession {
  status: "idle";
  previewUrl: null;
  receipt: null;
  warnings: [];
  error: null;
}

export interface ProcessingSession {
  status: "processing";
  previewUrl: string;
  receipt: null;
  warnings: [];
  error: null;
}

export interface ErrorSession {
  status: "error";
  previewUrl: string | null;
  receipt: null;
  warnings: [];
  error: ExtractionFailure;
}

export interface ReadySession {
  status: "ready";
  previewUrl: string | null;
  receipt: Receipt;
  warnings: ExtractionWarning[];
  error: null;
}

export type SessionState = IdleSession | ProcessingSession | ErrorSession | ReadySession;
export type PendingSession = IdleSession | ProcessingSession | ErrorSession;

export type SessionAction =
  | { type: "processing"; previewUrl: string }
  | { type: "extracted"; receipt: Receipt; warnings: ExtractionWarning[] }
  | { type: "failed"; error: ExtractionFailure }
  | { type: "reset" }
  | { type: "updateItemName"; id: string; raw: string }
  | { type: "updateItemNumber"; id: string; field: "qty" | "unitPrice" | "totalPrice"; raw: string }
  | { type: "addItem" }
  | { type: "removeItem"; id: string }
  | { type: "updateCost"; field: "tax" | "serviceCharge" | "discount"; raw: string };

export const initialSession: IdleSession = {
  status: "idle",
  previewUrl: null,
  receipt: null,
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
        warnings: [],
        error: null,
      };

    case "extracted":
      return {
        status: "ready",
        previewUrl: state.status === "processing" ? state.previewUrl : null,
        receipt: action.receipt,
        warnings: action.warnings,
        error: null,
      };

    case "failed":
      return {
        status: "error",
        previewUrl: state.status === "processing" ? state.previewUrl : null,
        receipt: null,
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
      }));

    case "updateCost":
      return updateReady(state, (ready) => ({
        ...ready,
        receipt: { ...ready.receipt, [action.field]: parseRupiah(action.raw) ?? 0 },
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

function updateReady(state: SessionState, update: (ready: ReadySession) => ReadySession): SessionState {
  if (state.status !== "ready") return state;
  return update(state);
}