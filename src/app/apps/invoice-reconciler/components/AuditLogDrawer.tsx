"use client";

import React from "react";
import { X, History, Shield } from "lucide-react";
import type { AuditLogEntry } from "../lib/types";

interface AuditLogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  logs: AuditLogEntry[];
}

export function AuditLogDrawer({ isOpen, onClose, logs }: AuditLogDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Append-Only Audit Log
              </h2>
              <p className="text-xs text-slate-500">
                Immutable governance trail ({logs.length} events)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Shield className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No audit events recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Actions such as data loads, AI extractions, flags, and approvals will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                      {entry.action}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(entry.timestamp).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "medium",
                      })}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
                    <span>
                      Actor:{" "}
                      <strong className="font-semibold text-slate-900">
                        {entry.actor_role}
                      </strong>
                    </span>
                    <span>
                      Invoice:{" "}
                      <strong className="font-mono text-slate-900">
                        {entry.invoice_no}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-1.5 text-[11px] text-slate-500">
                    Transition:{" "}
                    <span className="font-medium text-slate-700">
                      {entry.old_status}
                    </span>{" "}
                    →{" "}
                    <span className="font-medium text-slate-900">
                      {entry.new_status}
                    </span>
                  </div>

                  {entry.comment && (
                    <p className="mt-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-slate-700">
                      {entry.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
