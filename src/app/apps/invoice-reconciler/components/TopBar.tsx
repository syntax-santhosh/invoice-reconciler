"use client";

import React from "react";
import {
  ShieldCheck,
  Database,
  Download,
  UserCheck,
  Briefcase,
  History,
} from "lucide-react";
import type { UserRole } from "../lib/types";

interface TopBarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  redactedCount: number;
  onLoadSampleData: () => void;
  onExportCsv: () => void;
  onOpenAuditLog: () => void;
  auditCount: number;
  hasData: boolean;
}

export function TopBar({
  role,
  onRoleChange,
  redactedCount,
  onLoadSampleData,
  onExportCsv,
  onOpenAuditLog,
  auditCount,
  hasData,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              AI Invoice &amp; Bank Statement Reconciler
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Governed Mode: PII Masking Active ({redactedCount}{" "}
              {redactedCount === 1 ? "item" : "items"} redacted)
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Automated GSTIN &amp; bank ledger reconciliation with RBAC exception governance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Switcher Toggle */}
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Role Switcher"
          >
            <button
              type="button"
              onClick={() => onRoleChange("Finance Analyst")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                role === "Finance Analyst"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Finance Analyst
            </button>
            <button
              type="button"
              onClick={() => onRoleChange("Finance Manager")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                role === "Finance Manager"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Finance Manager
            </button>
          </div>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Database className="h-3.5 w-3.5 text-indigo-600" />
            Load Sample Data
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={!hasData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export Reconciled CSV
          </button>

          <button
            type="button"
            onClick={onOpenAuditLog}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <History className="h-3.5 w-3.5 text-slate-500" />
            Audit Log
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
              {auditCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
