"use client";

import React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  FileWarning,
  Flag,
  Check,
  X,
  Clock,
  Sparkles,
} from "lucide-react";
import type {
  ReconciledInvoice,
  ReconciliationStatus,
  UserRole,
} from "../lib/types";

export type FilterTab = "All" | ReconciliationStatus;

interface ReconciliationTableProps {
  invoices: ReconciledInvoice[];
  activeFilter: FilterTab;
  onFilterChange: (filter: FilterTab) => void;
  role: UserRole;
  onFlagClick: (invoice: ReconciledInvoice) => void;
  onApproveClick: (invoice: ReconciledInvoice) => void;
  onRejectClick: (invoice: ReconciledInvoice) => void;
}

const FILTER_TABS: FilterTab[] = [
  "All",
  "Matched",
  "Mismatch",
  "Duplicate",
  "Missing GST",
];

function formatINR(amount: number | null): string {
  if (amount === null) return "—";
  return `₹${amount.toLocaleString("en-IN")}`;
}

function StatusBadge({ status, reason }: { status: ReconciliationStatus; reason: string }) {
  const styles: Record<
    ReconciliationStatus,
    { bg: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    Matched: {
      bg: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: CheckCircle2,
    },
    Mismatch: {
      bg: "border-rose-200 bg-rose-50 text-rose-700",
      icon: AlertCircle,
    },
    Duplicate: {
      bg: "border-amber-200 bg-amber-50 text-amber-800",
      icon: Copy,
    },
    "Missing GST": {
      bg: "border-orange-200 bg-orange-50 text-orange-800",
      icon: FileWarning,
    },
  };

  const { bg, icon: Icon } = styles[status];

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${bg}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {status}
      </span>
      <span className="text-[11px] text-slate-500">{reason}</span>
    </div>
  );
}

export function ReconciliationTable({
  invoices,
  activeFilter,
  onFilterChange,
  role,
  onFlagClick,
  onApproveClick,
  onRejectClick,
}: ReconciliationTableProps) {
  const counts: Record<FilterTab, number> = {
    All: invoices.length,
    Matched: invoices.filter((i) => i.status === "Matched").length,
    Mismatch: invoices.filter((i) => i.status === "Mismatch").length,
    Duplicate: invoices.filter((i) => i.status === "Duplicate").length,
    "Missing GST": invoices.filter((i) => i.status === "Missing GST").length,
  };

  const filteredInvoices =
    activeFilter === "All"
      ? invoices
      : invoices.filter((i) => i.status === activeFilter);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tab}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {counts[tab]}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500">
          Active Role:{" "}
          <strong className="font-semibold text-slate-800">{role}</strong>
        </span>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3 sm:px-6">Invoice #</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">GSTIN</th>
              <th className="px-4 py-3 text-right">Invoice Amt</th>
              <th className="px-4 py-3 text-right">Ledger Amt</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right sm:px-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  {invoices.length === 0
                    ? 'No invoices loaded yet. Click "Load Sample Data" or upload a vendor invoice above.'
                    : `No invoices match the "${activeFilter}" filter.`}
                </td>
              </tr>
            ) : (
              filteredInvoices.map((inv) => {
                const isException = inv.status !== "Matched";

                return (
                  <tr
                    key={inv.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 sm:px-6">
                      <div className="flex items-center gap-1.5">
                        <span>{inv.invoice_no}</span>
                        {inv.source === "ai_extracted" && (
                          <span
                            title="Extracted via AI"
                            className="inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700"
                          >
                            <Sparkles className="mr-0.5 h-2.5 w-2.5" />
                            AI
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {inv.vendor_name}
                      </div>
                      {inv.matched_ledger_ref && (
                        <div className="text-[11px] text-slate-400">
                          Ref: {inv.matched_ledger_ref}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {inv.date}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                      {inv.gstin ? (
                        inv.gstin
                      ) : (
                        <span className="font-sans text-xs italic text-orange-600">
                          Missing
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-slate-900">
                      {formatINR(inv.amount)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-slate-700">
                      {formatINR(inv.ledger_amount)}
                    </td>

                    <td className="px-4 py-3.5">
                      <StatusBadge status={inv.status} reason={inv.reason} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                      {!isException ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                          <Check className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : inv.approval_status === "approved" ? (
                        <div className="inline-flex flex-col items-end">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            <Check className="h-3 w-3" />
                            Approved
                          </span>
                          {inv.approval_comment && (
                            <span
                              title={inv.approval_comment}
                              className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-400"
                            >
                              {inv.approval_comment}
                            </span>
                          )}
                        </div>
                      ) : inv.approval_status === "rejected" ? (
                        <div className="inline-flex flex-col items-end">
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                            <X className="h-3 w-3" />
                            Rejected
                          </span>
                          {inv.approval_comment && (
                            <span
                              title={inv.approval_comment}
                              className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-400"
                            >
                              {inv.approval_comment}
                            </span>
                          )}
                        </div>
                      ) : role === "Finance Analyst" ? (
                        inv.approval_status === "flagged" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                            <Clock className="h-3 w-3" />
                            Pending Manager
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onFlagClick(inv)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
                          >
                            <Flag className="h-3.5 w-3.5" />
                            Flag for Approval
                          </button>
                        )
                      ) : inv.approval_status === "flagged" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onApproveClick(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectClick(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-rose-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                          Awaiting Analyst Flag
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
