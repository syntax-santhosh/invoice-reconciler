"use client";

import React from "react";
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
} from "lucide-react";
import type { ReconciledInvoice } from "../lib/types";

interface KpiCardsProps {
  invoices: ReconciledInvoice[];
}

export function KpiCards({ invoices }: KpiCardsProps) {
  const totalInvoices = invoices.length;
  const matchedCount = invoices.filter((i) => i.status === "Matched").length;
  const exceptionsCount = invoices.filter((i) => i.status !== "Matched").length;
  const totalValueReconciled = invoices
    .filter((i) => i.status === "Matched")
    .reduce((sum, i) => sum + i.amount, 0);

  const cards = [
    {
      label: "Total Invoices",
      value: totalInvoices.toString(),
      subtext: "Processed in current batch",
      icon: FileText,
      iconBg: "bg-slate-100 text-slate-700",
    },
    {
      label: "Matched",
      value: matchedCount.toString(),
      subtext:
        totalInvoices > 0
          ? `${Math.round((matchedCount / totalInvoices) * 100)}% straight-through`
          : "Exact & fuzzy matched",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Exceptions",
      value: exceptionsCount.toString(),
      subtext: "Mismatch, Duplicate & Missing GST",
      icon: AlertTriangle,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Value Reconciled",
      value: `₹${totalValueReconciled.toLocaleString("en-IN")}`,
      subtext: "Verified against bank ledger",
      icon: IndianRupee,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-lg p-2 ${card.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">{card.subtext}</p>
          </div>
        );
      })}
    </section>
  );
}
