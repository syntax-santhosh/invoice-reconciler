"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { TopBar } from "./components/TopBar";
import { KpiCards } from "./components/KpiCards";
import { UploadDropzones } from "./components/UploadDropzones";
import {
  ReconciliationTable,
  type FilterTab,
} from "./components/ReconciliationTable";
import { ApprovalModal, type ModalActionType } from "./components/ApprovalModal";
import { AuditLogDrawer } from "./components/AuditLogDrawer";
import { SAMPLE_INVOICES, SAMPLE_LEDGER_ENTRIES } from "./lib/sample-data";
import { parseBankStatementCSV, reconcileInvoices } from "./lib/reconcile";
import type {
  AuditAction,
  AuditLogEntry,
  LedgerEntry,
  ReconciledInvoice,
  UserRole,
  VendorInvoice,
} from "./lib/types";

const STORAGE_KEY = "invoice_reconciler_state_v1";

interface PersistedState {
  role: UserRole;
  rawInvoices: VendorInvoice[];
  ledgerEntries: LedgerEntry[];
  reconciledInvoices: ReconciledInvoice[];
  auditLogs: AuditLogEntry[];
  redactedCount: number;
}

interface ToastState {
  id: number;
  type: "success" | "error";
  message: string;
}

export default function InvoiceReconcilerPage() {
  const [role, setRole] = useState<UserRole>("Finance Analyst");
  const [rawInvoices, setRawInvoices] = useState<VendorInvoice[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [reconciledInvoices, setReconciledInvoices] = useState<ReconciledInvoice[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [redactedCount, setRedactedCount] = useState<number>(0);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("All");
  const [isExtracting, setIsExtracting] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [modalState, setModalState] = useState<{
    invoice: ReconciledInvoice | null;
    actionType: ModalActionType | null;
  }>({ invoice: null, actionType: null });

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Hydrate from localStorage on mount
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedState>;
          if (parsed.role) setRole(parsed.role);
          if (Array.isArray(parsed.rawInvoices)) setRawInvoices(parsed.rawInvoices);
          if (Array.isArray(parsed.ledgerEntries)) setLedgerEntries(parsed.ledgerEntries);
          if (Array.isArray(parsed.reconciledInvoices)) {
            setReconciledInvoices(parsed.reconciledInvoices);
          }
          if (Array.isArray(parsed.auditLogs)) setAuditLogs(parsed.auditLogs);
          if (typeof parsed.redactedCount === "number") {
            setRedactedCount(parsed.redactedCount);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      } finally {
        setHydrated(true);
      }
    });
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedState = {
      role,
      rawInvoices,
      ledgerEntries,
      reconciledInvoices,
      auditLogs,
      redactedCount,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    role,
    rawInvoices,
    ledgerEntries,
    reconciledInvoices,
    auditLogs,
    redactedCount,
  ]);

  const appendAuditLog = useCallback(
    (
      action: AuditAction,
      invoiceNo: string,
      oldStatus: string,
      newStatus: string,
      comment: string,
      actorOverride?: UserRole
    ) => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        actor_role: actorOverride ?? role,
        action,
        invoice_no: invoiceNo,
        old_status: oldStatus,
        new_status: newStatus,
        comment,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [role]
  );

  const handleLoadSampleData = () => {
    const nextReconciled = reconcileInvoices(
      SAMPLE_INVOICES,
      SAMPLE_LEDGER_ENTRIES
    );
    setRawInvoices(SAMPLE_INVOICES);
    setLedgerEntries(SAMPLE_LEDGER_ENTRIES);
    setReconciledInvoices(nextReconciled);
    setActiveFilter("All");

    appendAuditLog(
      "SAMPLE_DATA_LOADED",
      "BATCH-SAMPLE-5",
      "Empty",
      "Reconciled (5 invoices)",
      "Loaded 5 Indian vendor invoices and 5 bank ledger rows for demo."
    );
    showToast("success", "Loaded 5 sample invoices & 5 bank ledger rows.");
  };

  const handleBankCsvSelected = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBankStatementCSV(text);
      if (parsed.length === 0) {
        showToast(
          "error",
          "Could not parse any valid rows from CSV. Expected columns: txn_date, description, amount, reference_no."
        );
        return;
      }

      setLedgerEntries(parsed);
      const nextReconciled = reconcileInvoices(
        rawInvoices,
        parsed,
        reconciledInvoices
      );
      setReconciledInvoices(nextReconciled);

      appendAuditLog(
        "LEDGER_CSV_UPLOADED",
        "LEDGER-CSV",
        `${ledgerEntries.length} rows`,
        `${parsed.length} rows`,
        `Uploaded bank statement "${file.name}" and re-ran reconciliation.`
      );
      showToast(
        "success",
        `Loaded ${parsed.length} bank ledger rows from ${file.name}.`
      );
    } catch {
      showToast("error", "Failed to read the selected CSV file.");
    }
  };

  const handleInvoiceFileSelected = async (file: File) => {
    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/reconcile/extract", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        invoice?: VendorInvoice;
        redacted_count?: number;
        error?: string;
      };

      if (typeof data.redacted_count === "number" && data.redacted_count > 0) {
        setRedactedCount((prev) => prev + data.redacted_count!);
      }

      if (!res.ok || !data.invoice) {
        showToast(
          "error",
          data.error || "AI extraction failed. Check GEMINI_API_KEY or file format."
        );
        return;
      }

      const extracted = data.invoice;
      const updatedRaw = [extracted, ...rawInvoices];
      const nextReconciled = reconcileInvoices(
        updatedRaw,
        ledgerEntries,
        reconciledInvoices
      );

      setRawInvoices(updatedRaw);
      setReconciledInvoices(nextReconciled);

      const matchedEntry = nextReconciled.find((r) => r.id === extracted.id);
      appendAuditLog(
        "AI_EXTRACTED",
        extracted.invoice_no,
        "Unprocessed",
        matchedEntry ? matchedEntry.status : "Extracted",
        `Extracted from "${file.name}" (${data.redacted_count ?? 0} PII items redacted before Gemini call).`
      );

      showToast(
        "success",
        `Extracted ${extracted.invoice_no} (${extracted.vendor_name}) • ${
          data.redacted_count ?? 0
        } PII items redacted.`
      );
    } catch {
      showToast("error", "Network error while calling /api/reconcile/extract.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleModalConfirm = (
    invoice: ReconciledInvoice,
    actionType: ModalActionType,
    comment: string
  ) => {
    const oldState = `${invoice.status} (${invoice.approval_status})`;

    const nextApprovalStatus =
      actionType === "flag"
        ? "flagged"
        : actionType === "approve"
        ? "approved"
        : "rejected";

    setReconciledInvoices((prev) =>
      prev.map((item) =>
        item.id === invoice.id
          ? {
              ...item,
              approval_status: nextApprovalStatus,
              approval_comment: comment,
            }
          : item
      )
    );

    const auditAction: AuditAction =
      actionType === "flag"
        ? "FLAGGED_FOR_APPROVAL"
        : actionType === "approve"
        ? "APPROVED"
        : "REJECTED";

    appendAuditLog(
      auditAction,
      invoice.invoice_no,
      oldState,
      `${invoice.status} (${nextApprovalStatus})`,
      comment
    );

    setModalState({ invoice: null, actionType: null });
    showToast(
      "success",
      actionType === "flag"
        ? `${invoice.invoice_no} flagged for Finance Manager approval.`
        : `${invoice.invoice_no} marked as ${nextApprovalStatus}.`
    );
  };

  const handleExportCsv = () => {
    if (reconciledInvoices.length === 0) return;

    const escapeCsv = (val: string | number | null) => {
      const str = val === null ? "" : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Invoice #",
      "Vendor",
      "Date",
      "GSTIN",
      "Invoice Amt",
      "Ledger Amt",
      "Status",
      "Reason",
      "Approval Status",
      "Approval Comment",
    ];

    const rows = reconciledInvoices.map((inv) => [
      inv.invoice_no,
      inv.vendor_name,
      inv.date,
      inv.gstin,
      inv.amount,
      inv.ledger_amount,
      inv.status,
      inv.reason,
      inv.approval_status,
      inv.approval_comment,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reconciled-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    appendAuditLog(
      "REPORT_EXPORTED",
      "ALL-INVOICES",
      "Table View",
      "CSV Downloaded",
      `Exported ${reconciledInvoices.length} reconciled rows to CSV.`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        role={role}
        onRoleChange={setRole}
        redactedCount={redactedCount}
        onLoadSampleData={handleLoadSampleData}
        onExportCsv={handleExportCsv}
        onOpenAuditLog={() => setIsAuditOpen(true)}
        auditCount={auditLogs.length}
        hasData={reconciledInvoices.length > 0}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
              toast.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards invoices={reconciledInvoices} />

        <UploadDropzones
          ledgerCount={ledgerEntries.length}
          isExtracting={isExtracting}
          onBankCsvSelected={handleBankCsvSelected}
          onInvoiceFileSelected={handleInvoiceFileSelected}
        />

        <ReconciliationTable
          invoices={reconciledInvoices}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          role={role}
          onFlagClick={(invoice) =>
            setModalState({ invoice, actionType: "flag" })
          }
          onApproveClick={(invoice) =>
            setModalState({ invoice, actionType: "approve" })
          }
          onRejectClick={(invoice) =>
            setModalState({ invoice, actionType: "reject" })
          }
        />
      </main>

      <ApprovalModal
        key={`${modalState.invoice?.id ?? "none"}-${modalState.actionType ?? "none"}`}
        invoice={modalState.invoice}
        actionType={modalState.actionType}
        onClose={() => setModalState({ invoice: null, actionType: null })}
        onConfirm={handleModalConfirm}
      />

      <AuditLogDrawer
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        logs={auditLogs}
      />
    </div>
  );
}
