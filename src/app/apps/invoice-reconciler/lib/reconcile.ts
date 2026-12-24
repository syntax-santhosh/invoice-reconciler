import {
  ApprovalStatus,
  LedgerEntry,
  ReconciledInvoice,
  VendorInvoice,
} from "./types";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeVendorWords(value: string): string[] {
  const stopWords = new Set(["pvt", "ltd", "private", "limited", "llp", "inc", "co"]);
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stopWords.has(w));
}

function vendorMatchesDescription(vendorName: string, description: string): boolean {
  const words = normalizeVendorWords(vendorName);
  if (words.length === 0) return false;
  const descLower = description.toLowerCase();
  const matchedWords = words.filter((w) => descLower.includes(w));
  return matchedWords.length >= Math.min(2, words.length);
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return Infinity;
  return Math.abs(a - b) / (1000 * 60 * 60 * 24);
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function isValidGSTIN(gstin: string): boolean {
  const trimmed = (gstin || "").trim().toUpperCase();
  return trimmed.length === 15 && GSTIN_REGEX.test(trimmed);
}

export function reconcileInvoices(
  invoices: VendorInvoice[],
  ledgerEntries: LedgerEntry[],
  previousState?: ReconciledInvoice[]
): ReconciledInvoice[] {
  const prevMap = new Map<string, { approval_status: ApprovalStatus; approval_comment: string | null }>();
  if (previousState) {
    for (const item of previousState) {
      prevMap.set(item.id, {
        approval_status: item.approval_status,
        approval_comment: item.approval_comment,
      });
    }
  }

  const seenKeys = new Map<string, string>(); // key -> invoice_no
  const usedLedgerIds = new Set<string>();

  return invoices.map((inv) => {
    const prev = prevMap.get(inv.id);
    const approval_status = prev?.approval_status ?? "none";
    const approval_comment = prev?.approval_comment ?? null;

    const dupKey = `${normalizeText(inv.vendor_name)}::${normalizeText(inv.invoice_no)}`;

    // 1. Duplicate check
    if (seenKeys.has(dupKey)) {
      const originalInvNo = seenKeys.get(dupKey)!;
      return {
        ...inv,
        status: "Duplicate",
        reason: `Duplicate of ${originalInvNo}`,
        ledger_amount: null,
        matched_ledger_ref: null,
        matched_ledger_date: null,
        match_type: "none",
        approval_status,
        approval_comment,
      };
    }
    seenKeys.set(dupKey, inv.invoice_no);

    // Find best matching ledger entry (exact first, then fuzzy)
    const normInvNo = normalizeText(inv.invoice_no);

    // Candidate A: Exact invoice_no in reference_no or description
    let matchedLedger = ledgerEntries.find(
      (l) =>
        !usedLedgerIds.has(l.id) &&
        normInvNo.length > 0 &&
        (normalizeText(l.reference_no) === normInvNo ||
          normalizeText(l.description).includes(normInvNo))
    );

    let matchStrategy: "invoice_no" | "fuzzy_vendor" | "none" = matchedLedger
      ? "invoice_no"
      : "none";

    // Candidate B: Fuzzy match on vendor_name + date (±3 days)
    if (!matchedLedger) {
      const fuzzyCandidates = ledgerEntries.filter(
        (l) =>
          !usedLedgerIds.has(l.id) &&
          vendorMatchesDescription(inv.vendor_name, l.description) &&
          daysBetween(inv.date, l.txn_date) <= 3
      );
      if (fuzzyCandidates.length > 0) {
        // Pick closest amount
        fuzzyCandidates.sort(
          (a, b) => Math.abs(a.amount - inv.amount) - Math.abs(b.amount - inv.amount)
        );
        matchedLedger = fuzzyCandidates[0];
        matchStrategy = "fuzzy_vendor";
      }
    }

    if (matchedLedger) {
      usedLedgerIds.add(matchedLedger.id);
    }

    // 2. Missing GSTIN check
    if (!isValidGSTIN(inv.gstin)) {
      const reason =
        inv.gstin && inv.gstin.trim().length > 0
          ? "Invalid 15-char GSTIN"
          : "Missing 15-char GSTIN";
      return {
        ...inv,
        status: "Missing GST",
        reason,
        ledger_amount: matchedLedger ? matchedLedger.amount : null,
        matched_ledger_ref: matchedLedger ? matchedLedger.reference_no : null,
        matched_ledger_date: matchedLedger ? matchedLedger.txn_date : null,
        match_type: matchedLedger ? (matchStrategy === "invoice_no" ? "exact" : "fuzzy") : "none",
        approval_status,
        approval_comment,
      };
    }

    // 3. No ledger entry found
    if (!matchedLedger) {
      return {
        ...inv,
        status: "Mismatch",
        reason: "No matching ledger entry",
        ledger_amount: null,
        matched_ledger_ref: null,
        matched_ledger_date: null,
        match_type: "none",
        approval_status,
        approval_comment,
      };
    }

    const diff = Math.abs(inv.amount - matchedLedger.amount);

    // 4. Exact match (diff <= 0.01) or Fuzzy rounding tolerance (±₹10)
    if (diff <= 0.01 && matchStrategy === "invoice_no") {
      return {
        ...inv,
        status: "Matched",
        reason: "Exact match (Invoice # & Amount)",
        ledger_amount: matchedLedger.amount,
        matched_ledger_ref: matchedLedger.reference_no,
        matched_ledger_date: matchedLedger.txn_date,
        match_type: "exact",
        approval_status,
        approval_comment,
      };
    }

    if (diff <= 10) {
      return {
        ...inv,
        status: "Matched",
        reason:
          diff === 0
            ? "Fuzzy match (Vendor & Date ±3d)"
            : `Matched (±₹${diff.toFixed(0)} rounding tolerance)`,
        ledger_amount: matchedLedger.amount,
        matched_ledger_ref: matchedLedger.reference_no,
        matched_ledger_date: matchedLedger.txn_date,
        match_type: "fuzzy",
        approval_status,
        approval_comment,
      };
    }

    // 5. Amount Mismatch
    return {
      ...inv,
      status: "Mismatch",
      reason: `Diff: ${formatINR(diff)}`,
      ledger_amount: matchedLedger.amount,
      matched_ledger_ref: matchedLedger.reference_no,
      matched_ledger_date: matchedLedger.txn_date,
      match_type: matchStrategy === "invoice_no" ? "exact" : "fuzzy",
      approval_status,
      approval_comment,
    };
  });
}

/**
 * Parses a bank statement CSV string into LedgerEntry[].
 * Supports flexible column names: txn_date/date, description/narration, amount/debit/credit, reference_no/ref.
 */
export function parseBankStatementCSV(csvText: string): LedgerEntry[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
  const dateIdx = headers.findIndex((h) => h.includes("date"));
  const descIdx = headers.findIndex((h) => h.includes("desc") || h.includes("narration") || h.includes("particular"));
  const amtIdx = headers.findIndex((h) => h.includes("amount") || h.includes("debit") || h.includes("value"));
  const refIdx = headers.findIndex((h) => h.includes("ref") || h.includes("utr") || h.includes("cheque"));

  const entries: LedgerEntry[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 2) continue;

    const rawAmt = cols[amtIdx >= 0 ? amtIdx : 2] ?? "0";
    const parsedAmt = Math.abs(parseFloat(rawAmt.replace(/[^0-9.-]/g, "")));
    if (Number.isNaN(parsedAmt) || parsedAmt === 0) continue;

    entries.push({
      id: `led-csv-${Date.now()}-${i}`,
      txn_date: cols[dateIdx >= 0 ? dateIdx : 0] || new Date().toISOString().slice(0, 10),
      description: cols[descIdx >= 0 ? descIdx : 1] || "Bank Transaction",
      amount: parsedAmt,
      reference_no: cols[refIdx >= 0 ? refIdx : 3] || `REF-${i}`,
    });
  }

  return entries;
}
