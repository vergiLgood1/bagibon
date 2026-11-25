export type Rupiah = number;

export interface ReceiptItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: Rupiah | null;
  totalPrice: Rupiah;
}

export interface Participant {
  id: string;
  name: string;
}

/** Maps item id to the participant ids sharing that item. */
export type Assignments = Record<string, string[]>;

export interface Receipt {
  merchant: string | null;
  items: ReceiptItem[];
  tax: Rupiah;
  serviceCharge: Rupiah;
  discount: Rupiah;
  /** Grand total as printed on the receipt, used only to warn on mismatches. */
  extractedGrandTotal: Rupiah | null;
}

export interface ParticipantShare {
  participantId: string;
  itemSubtotal: Rupiah;
  taxShare: Rupiah;
  serviceShare: Rupiah;
  discountShare: Rupiah;
  total: Rupiah;
  items: Array<{ itemId: string; share: Rupiah }>;
}

export type SplitWarningCode =
  | "no_participants"
  | "unassigned_items"
  | "discount_exceeds_total";

export interface SplitResult {
  perParticipant: ParticipantShare[];
  unassignedItemIds: string[];
  /** Items plus their proportional tax/service/discount that no participant covers. */
  unassignedTotal: Rupiah;
  itemsTotal: Rupiah;
  appliedDiscount: Rupiah;
  grandTotal: Rupiah;
  warnings: SplitWarningCode[];
}