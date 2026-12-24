export type UserRole = "Finance Analyst" | "Finance Manager";

export type ReconciliationStatus =
  | "Matched"
  | "Mismatch"
  | "Duplicate"
  | "Missing GST";

export type ApprovalStatus = "none" | "flagged" | "approved" | "rejected";

export interface LineItem {
  description: string;
  quantity?: number;
  unit_price?: number;
  amount: number;
}

export interface VendorInvoice {
  id: string;
  vendor_name: string;
  invoice_no: string;
  gstin: string;
  subtotal: number;
  tax_amount: number;
  amount: number;
  date: string; // YYYY-MM-DD
  line_items: LineItem[];
  source?: "sample" | "ai_extracted";
}

export interface LedgerEntry {
  id: string;
  txn_date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  reference_no: string;
}

export interface ReconciledInvoice extends VendorInvoice {
  status: ReconciliationStatus;
  reason: string;
  ledger_amount: number | null;
  matched_ledger_ref: string | null;
  matched_ledger_date: string | null;
  match_type: "exact" | "fuzzy" | "none";
  approval_status: ApprovalStatus;
  approval_comment: string | null;
}

export type AuditAction =
  | "SAMPLE_DATA_LOADED"
  | "LEDGER_CSV_UPLOADED"
  | "AI_EXTRACTED"
  | "RECONCILIATION_RUN"
  | "FLAGGED_FOR_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "REPORT_EXPORTED";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor_role: UserRole;
  action: AuditAction;
  invoice_no: string;
  old_status: string;
  new_status: string;
  comment: string;
}
