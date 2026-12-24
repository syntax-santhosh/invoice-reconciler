import { LedgerEntry, VendorInvoice } from "./types";

export const SAMPLE_LEDGER_ENTRIES: LedgerEntry[] = [
  {
    id: "led-1",
    txn_date: "2026-12-03",
    description: "NEFT/ZETA CLOUD TECHNOLOGIES/INV-2026-101",
    amount: 47200,
    reference_no: "INV-2026-101",
  },
  {
    id: "led-2",
    txn_date: "2026-12-06",
    description: "RTGS/BHARAT LOGISTICS PVT LTD/SETTLEMENT",
    amount: 18502,
    reference_no: "UTR9920184421",
  },
  {
    id: "led-3",
    txn_date: "2026-12-10",
    description: "IMPS/APEX OFFICE SUPPLIES/INV-2026-103",
    amount: 12150,
    reference_no: "INV-2026-103",
  },
  {
    id: "led-4",
    txn_date: "2026-12-14",
    description: "NEFT/MEHTA IT SOLUTIONS/BILL-889",
    amount: 29500,
    reference_no: "UTR7712093310",
  },
  {
    id: "led-5",
    txn_date: "2026-12-18",
    description: "UPI/SHARMA PRINTWORKS/INV-2026-105",
    amount: 6490,
    reference_no: "INV-2026-105",
  },
];

export const SAMPLE_INVOICES: VendorInvoice[] = [
  // 1. Exact Matched (invoice_no + amount)
  {
    id: "inv-1",
    vendor_name: "Zeta Cloud Technologies Pvt Ltd",
    invoice_no: "INV-2026-101",
    gstin: "27AAACZ1234F1Z5",
    subtotal: 40000,
    tax_amount: 7200,
    amount: 47200,
    date: "2026-12-03",
    line_items: [
      { description: "Managed Kubernetes Cluster (Dec 2026)", quantity: 1, unit_price: 40000, amount: 40000 },
    ],
    source: "sample",
  },
  // 2. Fuzzy Matched (vendor_name + date within ±3 days + amount within ±₹10 tolerance: ₹18,500 vs ₹18,502)
  {
    id: "inv-2",
    vendor_name: "Bharat Logistics Pvt Ltd",
    invoice_no: "INV-2026-102",
    gstin: "29AABCB4521K1Z8",
    subtotal: 15678,
    tax_amount: 2822,
    amount: 18500,
    date: "2026-12-05",
    line_items: [
      { description: "Interstate Freight & Warehousing", quantity: 1, unit_price: 15678, amount: 15678 },
    ],
    source: "sample",
  },
  // 3. Amount Mismatch (₹12,500 invoice vs ₹12,150 ledger -> Diff: ₹350)
  {
    id: "inv-3",
    vendor_name: "Apex Office Supplies",
    invoice_no: "INV-2026-103",
    gstin: "07AAACA9812D1Z2",
    subtotal: 10593,
    tax_amount: 1907,
    amount: 12500,
    date: "2026-12-10",
    line_items: [
      { description: "Ergonomic Chairs & Desk Monitors", quantity: 2, unit_price: 5296.5, amount: 10593 },
    ],
    source: "sample",
  },
  // 4. Duplicate Invoice (same vendor_name + invoice_no as INV-2026-102)
  {
    id: "inv-4",
    vendor_name: "Bharat Logistics Pvt Ltd",
    invoice_no: "INV-2026-102",
    gstin: "29AABCB4521K1Z8",
    subtotal: 15678,
    tax_amount: 2822,
    amount: 18500,
    date: "2026-12-05",
    line_items: [
      { description: "Interstate Freight & Warehousing (Resubmitted)", quantity: 1, unit_price: 15678, amount: 15678 },
    ],
    source: "sample",
  },
  // 5. Missing GSTIN Invoice
  {
    id: "inv-5",
    vendor_name: "Sharma Printworks",
    invoice_no: "INV-2026-105",
    gstin: "",
    subtotal: 5500,
    tax_amount: 990,
    amount: 6490,
    date: "2026-12-18",
    line_items: [
      { description: "Corporate Brochures & Stationery", quantity: 500, unit_price: 11, amount: 5500 },
    ],
    source: "sample",
  },
];
