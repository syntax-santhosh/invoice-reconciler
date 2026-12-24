# AI Invoice & Bank Statement Reconciler

**Live App:** [https://invoice-reconciler-oufw-pjajor8lf-syntax-santhoshs-projects.vercel.app/apps/invoice-reconciler](https://invoice-reconciler-oufw-pjajor8lf-syntax-santhoshs-projects.vercel.app/apps/invoice-reconciler)

An enterprise-ready Accounts Payable web application that automates matching Indian vendor invoices against bank statement CSVs, masks sensitive PII before AI processing, and routes exceptions through a governed approval workflow.

## Why Use This Web App?

- **Zero-Trust PII Governance**: Automatically redacts emails (`[EMAIL_MASKED]`), phone numbers (`[PHONE_MASKED]`), and bank account numbers (`[ACCOUNT_MASKED]`) before any invoice data reaches the AI model, with a live redaction counter in the header.
- **Instant AI Invoice Extraction**: Supports drag-and-drop extraction from `.pdf`, `.png`, `.jpg`, and `.txt` invoices via Google Gemini (`gemini-3.5-flash-lite`), returning validated structured JSON (`vendor_name`, `invoice_no`, `date`, `gstin`, `subtotal`, `tax_amount`, `amount`, `line_items`).
- **Deterministic + Fuzzy Reconciliation**: Combines exact invoice number/amount matching with fuzzy matching on vendor name, date (`±3` days), and rounding tolerance (`±₹10`) to categorize every row as `Matched`, `Mismatch`, `Duplicate`, or `Missing GST`.
- **Strict Role-Based Access Control (RBAC)**:
  - **Finance Analyst**: Uploads bank statement CSVs and vendor invoices, triggers reconciliation, and flags exceptions for review—without access to `Approve` or `Reject` controls.
  - **Finance Manager**: Reviews flagged exceptions, enforces mandatory audit comments on `Approve`/`Reject` decisions, and exports reconciled CSV reports.
- **Full Auditability & Instant Demo**: Features an append-only Audit Log drawer tracking every action (`AI_EXTRACTED`, `FLAGGED_FOR_APPROVAL`, `APPROVED`, `REJECTED`, `REPORT_EXPORTED`), KPI summary cards, filterable exception views, and a 1-click **Load Sample Data** mode.

## Tech Stack

- **Frontend & API**: Next.js (App Router), TypeScript, Tailwind CSS, `lucide-react`
- **AI Engine**: Google Gemini API (`gemini-3.5-flash-lite`)
- **Deployment**: Vercel (`/apps/invoice-reconciler` & `/api/reconcile/extract`)
