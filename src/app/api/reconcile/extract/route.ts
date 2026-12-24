import { NextRequest, NextResponse } from "next/server";
import { maskPII } from "../../../apps/invoice-reconciler/lib/pii";
import type { LineItem, VendorInvoice } from "../../../apps/invoice-reconciler/lib/types";

interface RawExtractedInvoice {
  vendor_name?: unknown;
  invoice_no?: unknown;
  date?: unknown;
  gstin?: unknown;
  subtotal?: unknown;
  tax_amount?: unknown;
  amount?: unknown;
  line_items?: unknown;
}

function toNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toStringSafe(val: unknown, fallback = ""): string {
  if (typeof val === "string") return val.trim();
  if (typeof val === "number") return String(val);
  return fallback;
}

function normalizeLineItems(raw: unknown): LineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .map((item) => ({
      description: toStringSafe(item.description, "Item"),
      quantity: item.quantity !== undefined ? toNumber(item.quantity, 1) : undefined,
      unit_price: item.unit_price !== undefined ? toNumber(item.unit_price, 0) : undefined,
      amount: toNumber(item.amount, 0),
    }));
}

function extractJsonFromGeminiText(rawText: string): RawExtractedInvoice {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  return JSON.parse(jsonSlice) as RawExtractedInvoice;
}

export async function POST(req: NextRequest) {
  let redactedCount = 0;

  try {
    const contentType = req.headers.get("content-type") || "";
    let textContent = "";
    let fileName = "uploaded-invoice";
    let mimeType = "text/plain";
    let base64Data: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const textField = formData.get("text");

      if (file instanceof File) {
        fileName = file.name || fileName;
        mimeType = file.type || "application/octet-stream";

        const isTextLike =
          mimeType.startsWith("text/") ||
          fileName.toLowerCase().endsWith(".txt") ||
          fileName.toLowerCase().endsWith(".eml");

        if (isTextLike) {
          textContent = await file.text();
        } else {
          const allowedMime = [
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/jpg",
            "image/webp",
          ];
          const lower = fileName.toLowerCase();
          if (
            !allowedMime.includes(mimeType) &&
            !lower.endsWith(".pdf") &&
            !lower.endsWith(".png") &&
            !lower.endsWith(".jpg") &&
            !lower.endsWith(".jpeg")
          ) {
            return NextResponse.json(
              {
                error: "Unsupported file format. Upload .pdf, .png, .jpg, or .txt.",
                redacted_count: 0,
              },
              { status: 400 }
            );
          }

          if (mimeType === "image/jpg") mimeType = "image/jpeg";
          if (!mimeType || mimeType === "application/octet-stream") {
            if (lower.endsWith(".pdf")) mimeType = "application/pdf";
            else if (lower.endsWith(".png")) mimeType = "image/png";
            else mimeType = "image/jpeg";
          }

          const arrayBuffer = await file.arrayBuffer();
          base64Data = Buffer.from(arrayBuffer).toString("base64");
        }
      } else if (typeof textField === "string") {
        textContent = textField;
      } else {
        return NextResponse.json(
          { error: "No file or text content provided.", redacted_count: 0 },
          { status: 400 }
        );
      }
    } else {
      const body = (await req.json()) as { text?: string; fileName?: string };
      textContent = typeof body.text === "string" ? body.text : "";
      fileName = body.fileName || fileName;
    }

    // Mask PII BEFORE any text/prompt hits Gemini
    const piiFile = maskPII(fileName);
    const piiText = maskPII(textContent);
    redactedCount = piiFile.redactedCount + piiText.redactedCount;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in .env.local or use 'Load Sample Data' for instant offline demo.",
          redacted_count: redactedCount,
        },
        { status: 400 }
      );
    }

    const extractionPrompt = [
      "You are an Indian enterprise Accounts Payable extraction engine.",
      "Extract the vendor invoice details and return ONLY valid JSON (no markdown, no explanation) matching this exact schema:",
      "{",
      '  "vendor_name": string,',
      '  "invoice_no": string,',
      '  "date": "YYYY-MM-DD",',
      '  "gstin": string (15-character Indian GSTIN or "" if missing),',
      '  "subtotal": number,',
      '  "tax_amount": number,',
      '  "amount": number (total invoice amount),',
      '  "line_items": [{ "description": string, "quantity": number, "unit_price": number, "amount": number }]',
      "}",
      "Do not include any personal emails, phone numbers, or bank account numbers in your output.",
      piiText.maskedText ? `\nRedacted Invoice Text:\n${piiText.maskedText}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const parts: Array<Record<string, unknown>> = [{ text: extractionPrompt }];
    if (base64Data) {
      parts.push({
        inlineData: {
          mimeType,
          data: base64Data,
        },
      });
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Gemini API request failed (${geminiRes.status}). ${errBody.slice(0, 180)}`,
          redacted_count: redactedCount,
        },
        { status: 502 }
      );
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const modelText =
      geminiData.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n")
        .trim() || "";

    if (!modelText) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty extraction response.",
          redacted_count: redactedCount,
        },
        { status: 422 }
      );
    }

    let parsed: RawExtractedInvoice;
    try {
      parsed = extractJsonFromGeminiText(modelText);
    } catch {
      return NextResponse.json(
        {
          error: "Failed to parse structured JSON from AI extraction response.",
          redacted_count: redactedCount,
        },
        { status: 422 }
      );
    }

    const vendorName = toStringSafe(parsed.vendor_name);
    const invoiceNo = toStringSafe(parsed.invoice_no);
    const amount = toNumber(parsed.amount, 0);

    if (!vendorName || !invoiceNo || amount <= 0) {
      return NextResponse.json(
        {
          error:
            "Extracted invoice is missing required fields (vendor_name, invoice_no, or positive amount).",
          redacted_count: redactedCount,
        },
        { status: 422 }
      );
    }

    const subtotal = toNumber(parsed.subtotal, amount);
    const taxAmount = toNumber(parsed.tax_amount, Math.max(0, amount - subtotal));

    const invoice: VendorInvoice = {
      id: `inv-ai-${Date.now()}`,
      vendor_name: vendorName,
      invoice_no: invoiceNo,
      date: toStringSafe(parsed.date, new Date().toISOString().slice(0, 10)),
      gstin: toStringSafe(parsed.gstin, "").toUpperCase(),
      subtotal,
      tax_amount: taxAmount,
      amount,
      line_items: normalizeLineItems(parsed.line_items),
      source: "ai_extracted",
    };

    return NextResponse.json({
      invoice,
      redacted_count: redactedCount,
      masked_preview: piiText.maskedText ? piiText.maskedText.slice(0, 400) : null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected extraction error";
    return NextResponse.json(
      { error: message, redacted_count: redactedCount },
      { status: 500 }
    );
  }
}
