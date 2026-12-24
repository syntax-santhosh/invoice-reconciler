"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileSpreadsheet, Sparkles, Loader2 } from "lucide-react";

interface UploadDropzonesProps {
  ledgerCount: number;
  isExtracting: boolean;
  onBankCsvSelected: (file: File) => void;
  onInvoiceFileSelected: (file: File) => void;
}

export function UploadDropzones({
  ledgerCount,
  isExtracting,
  onBankCsvSelected,
  onInvoiceFileSelected,
}: UploadDropzonesProps) {
  const csvInputRef = useRef<HTMLInputElement>(null);
  const invInputRef = useRef<HTMLInputElement>(null);
  const [csvDragActive, setCsvDragActive] = useState(false);
  const [invDragActive, setInvDragActive] = useState(false);

  const handleCsvDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setCsvDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onBankCsvSelected(file);
  };

  const handleInvDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setInvDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onInvoiceFileSelected(file);
  };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Bank Statement CSV Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setCsvDragActive(true);
        }}
        onDragLeave={() => setCsvDragActive(false)}
        onDrop={handleCsvDrop}
        onClick={() => csvInputRef.current?.click()}
        className={`group flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-dashed p-4 transition ${
          csvDragActive
            ? "border-indigo-500 bg-indigo-50/50"
            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
        }`}
      >
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onBankCsvSelected(file);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              Upload Bank Statement CSV
            </p>
            <p className="text-xs text-slate-500">
              Drag &amp; drop <code className="text-slate-700">.csv</code> (txn_date, description, amount, reference_no)
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          {ledgerCount} {ledgerCount === 1 ? "row" : "rows"} loaded
        </span>
      </div>

      {/* Vendor Invoice AI Extraction Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setInvDragActive(true);
        }}
        onDragLeave={() => setInvDragActive(false)}
        onDrop={handleInvDrop}
        onClick={() => !isExtracting && invInputRef.current?.click()}
        className={`group flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-dashed p-4 transition ${
          invDragActive
            ? "border-indigo-500 bg-indigo-50/50"
            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
        } ${isExtracting ? "pointer-events-none opacity-75" : ""}`}
      >
        <input
          ref={invInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onInvoiceFileSelected(file);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            {isExtracting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <UploadCloud className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              {isExtracting
                ? "Masking PII & Extracting via Gemini..."
                : "Upload Vendor Invoice for AI Extraction"}
            </p>
            <p className="text-xs text-slate-500">
              Supports <code className="text-slate-700">.pdf</code>,{" "}
              <code className="text-slate-700">.png</code>,{" "}
              <code className="text-slate-700">.jpg</code>, or{" "}
              <code className="text-slate-700">.txt</code> mock email
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          PII-Safe AI
        </span>
      </div>
    </section>
  );
}
