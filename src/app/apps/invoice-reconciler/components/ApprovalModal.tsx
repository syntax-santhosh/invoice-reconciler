"use client";

import React, { useState } from "react";
import { X, Flag, CheckCircle2, XCircle } from "lucide-react";
import type { ReconciledInvoice } from "../lib/types";

export type ModalActionType = "flag" | "approve" | "reject";

interface ApprovalModalProps {
  invoice: ReconciledInvoice | null;
  actionType: ModalActionType | null;
  onClose: () => void;
  onConfirm: (invoice: ReconciledInvoice, actionType: ModalActionType, comment: string) => void;
}

export function ApprovalModal({
  invoice,
  actionType,
  onClose,
  onConfirm,
}: ApprovalModalProps) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  if (!invoice || !actionType) return null;

  const isManagerDecision = actionType === "approve" || actionType === "reject";

  const config = {
    flag: {
      title: "Flag Exception for Manager Approval",
      description: `Escalate ${invoice.invoice_no} (${invoice.status}: ${invoice.reason}) to Finance Manager.`,
      buttonLabel: "Flag for Approval",
      buttonClass: "bg-amber-600 hover:bg-amber-700 text-white",
      icon: Flag,
      iconClass: "bg-amber-50 text-amber-600",
    },
    approve: {
      title: "Approve Exception",
      description: `Approve ${invoice.invoice_no} (${invoice.vendor_name}) despite "${invoice.reason}".`,
      buttonLabel: "Confirm Approval",
      buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    reject: {
      title: "Reject Exception",
      description: `Reject ${invoice.invoice_no} (${invoice.vendor_name}) and hold payment.`,
      buttonLabel: "Confirm Rejection",
      buttonClass: "bg-rose-600 hover:bg-rose-700 text-white",
      icon: XCircle,
      iconClass: "bg-rose-50 text-rose-600",
    },
  }[actionType];

  const Icon = config.icon;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (isManagerDecision && !trimmed) {
      setError("A governance comment is mandatory for Approve/Reject decisions.");
      return;
    }
    onConfirm(
      invoice,
      actionType,
      trimmed || (actionType === "flag" ? "Flagged for Finance Manager review" : "")
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`rounded-xl p-2.5 ${config.iconClass}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {config.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {config.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Invoice Amount:</span>
              <span className="font-semibold text-slate-900">
                ₹{invoice.amount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Ledger Amount:</span>
              <span className="font-semibold text-slate-900">
                {invoice.ledger_amount !== null
                  ? `₹${invoice.ledger_amount.toLocaleString("en-IN")}`
                  : "—"}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="approval-comment"
              className="block text-xs font-medium text-slate-700"
            >
              Audit Comment{" "}
              {isManagerDecision ? (
                <span className="text-rose-600">* (Required)</span>
              ) : (
                <span className="text-slate-400">(Optional)</span>
              )}
            </label>
            <textarea
              id="approval-comment"
              rows={3}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError("");
              }}
              placeholder={
                isManagerDecision
                  ? "Enter rationale for audit trail (e.g., Verified TDS deduction of ₹350)..."
                  : "Add context for Finance Manager..."
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`rounded-lg px-4 py-2 text-xs font-medium shadow-xs transition ${config.buttonClass}`}
            >
              {config.buttonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
