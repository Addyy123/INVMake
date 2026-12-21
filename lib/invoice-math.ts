import type {
  InvoiceCalculations,
  InvoiceItem,
  InvoiceRecord,
  LineItemCalculated,
  TaxSlabSummary,
  ValidationIssue,
} from './types';

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function safeNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function calculateLineItem(item: InvoiceItem): LineItemCalculated {
  const qty = Math.max(0, safeNumber(item.quantity));
  const rate = Math.max(0, safeNumber(item.rate));
  const cgstPercent = Math.max(0, safeNumber(item.cgstPercent));
  const sgstPercent = Math.max(0, safeNumber(item.sgstPercent));

  const taxableAmount = round2(qty * rate);
  const cgstAmount = round2((taxableAmount * cgstPercent) / 100);
  const sgstAmount = round2((taxableAmount * sgstPercent) / 100);
  const totalTax = round2(cgstAmount + sgstAmount);
  const totalAmount = round2(taxableAmount + totalTax);

  return {
    id: item.id,
    taxableAmount,
    cgstPercent,
    cgstAmount,
    sgstPercent,
    sgstAmount,
    totalTax,
    totalAmount,
  };
}

export function calculateInvoiceTotals(
  items: InvoiceItem[],
  enableRounding: boolean
): InvoiceCalculations {
  const lines = items.map(calculateLineItem);

  const subtotal = round2(lines.reduce((sum, l) => sum + l.taxableAmount, 0));
  const totalCgst = round2(lines.reduce((sum, l) => sum + l.cgstAmount, 0));
  const totalSgst = round2(lines.reduce((sum, l) => sum + l.sgstAmount, 0));
  const totalTax = round2(totalCgst + totalSgst);
  const rawTotal = round2(subtotal + totalTax);
  const roundedTotal = enableRounding ? Math.round(rawTotal) : rawTotal;
  const rounding = round2(roundedTotal - rawTotal);
  const grandTotal = round2(roundedTotal);

  const slabMap = new Map<string, TaxSlabSummary>();
  for (const line of lines) {
    const key = `${line.cgstPercent}-${line.sgstPercent}`;
    const existing = slabMap.get(key);
    if (existing) {
      existing.taxableAmount = round2(existing.taxableAmount + line.taxableAmount);
      existing.cgstAmount = round2(existing.cgstAmount + line.cgstAmount);
      existing.sgstAmount = round2(existing.sgstAmount + line.sgstAmount);
    } else {
      slabMap.set(key, {
        cgstPercent: line.cgstPercent,
        sgstPercent: line.sgstPercent,
        taxableAmount: line.taxableAmount,
        cgstAmount: line.cgstAmount,
        sgstAmount: line.sgstAmount,
      });
    }
  }

  const taxBreakup = Array.from(slabMap.values()).sort(
    (a, b) => a.cgstPercent + a.sgstPercent - (b.cgstPercent + b.sgstPercent)
  );

  return {
    lines,
    subtotal,
    totalCgst,
    totalSgst,
    totalTax,
    rawTotal,
    rounding,
    grandTotal,
    amountInWords: numberToIndianWords(grandTotal),
    taxBreakup,
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function convertBelowThousand(n: number): string {
  let words = '';
  const num = Math.floor(n);

  if (num >= 100) {
    words += `${ONES[Math.floor(num / 100)]} Hundred`;
    if (num % 100 > 0) words += ' ';
  }

  const remainder = num % 100;
  if (remainder > 0) {
    if (remainder < 20) {
      words += ONES[remainder];
    } else {
      words += TENS[Math.floor(remainder / 10)];
      if (remainder % 10 > 0) {
        words += `-${ONES[remainder % 10]}`;
      }
    }
  }

  return words.trim();
}

function integerToIndianWords(n: number): string {
  if (n === 0) return 'Zero';

  let remaining = Math.floor(Math.abs(n));
  const parts: string[] = [];

  const crore = Math.floor(remaining / 10000000);
  if (crore > 0) {
    parts.push(`${integerToIndianWords(crore)} Crore`);
    remaining %= 10000000;
  }

  const lakh = Math.floor(remaining / 100000);
  if (lakh > 0) {
    parts.push(`${convertBelowThousand(lakh)} Lakh`);
    remaining %= 100000;
  }

  const thousand = Math.floor(remaining / 1000);
  if (thousand > 0) {
    parts.push(`${convertBelowThousand(thousand)} Thousand`);
    remaining %= 1000;
  }

  if (remaining > 0) {
    parts.push(convertBelowThousand(remaining));
  }

  return parts.join(' ').trim();
}

export function numberToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Indian Rupee – Zero Only';
  }

  const rounded = round2(Math.abs(amount));
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const rupeeWords = integerToIndianWords(rupees);
  if (paise > 0) {
    const paiseWords = convertBelowThousand(paise);
    return `Indian Rupee – ${rupeeWords} and ${paiseWords} Paise Only`;
  }

  return `Indian Rupee – ${rupeeWords} Only`;
}

export function formatINR(amount: number): string {
  const safe = round2(safeNumber(amount));
  return safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatQty(qty: number): string {
  const safe = safeNumber(qty);
  if (Number.isInteger(safe)) {
    return String(safe);
  }
  return safe.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

export function formatInvoiceDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate || '—';
  }
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export function formatRate(percent: number): string {
  const safe = safeNumber(percent);
  return Number.isInteger(safe) ? `${safe}%` : `${round2(safe)}%`;
}

export function isValidGSTIN(gstin: string): boolean {
  const trimmed = gstin.trim().toUpperCase();
  if (!trimmed) return false;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
    trimmed
  );
}

export function getFinancialYearLabel(dateStr?: string): string {
  const d = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(d.getTime())) return '2026-27';
  const year = d.getFullYear();
  const month = d.getMonth(); // 0-indexed: April = 3
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function getNextInvoiceNumber(
  prefix: string,
  existingNumbers: string[]
): string {
  const cleanPrefix = prefix.trim() || 'INV/2026-27/';
  let maxSeq = 0;

  for (const num of existingNumbers) {
    if (num.startsWith(cleanPrefix)) {
      const tail = num.slice(cleanPrefix.length);
      const match = tail.match(/^(\d+)$/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (parsed > maxSeq) maxSeq = parsed;
      }
    } else {
      const fallback = num.match(/(\d+)$/);
      if (fallback && existingNumbers.length > 0 && cleanPrefix === '') {
        const parsed = parseInt(fallback[1], 10);
        if (parsed > maxSeq) maxSeq = parsed;
      }
    }
  }

  return `${cleanPrefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function validateInvoice(invoice: InvoiceRecord): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!invoice.company.name.trim()) {
    issues.push({
      field: 'company.name',
      message: 'Company name is required.',
      severity: 'error',
    });
  }

  if (!invoice.invoiceNumber.trim()) {
    issues.push({
      field: 'invoiceNumber',
      message: 'Invoice number is required.',
      severity: 'error',
    });
  }

  if (!invoice.invoiceDate.trim()) {
    issues.push({
      field: 'invoiceDate',
      message: 'Invoice date is required.',
      severity: 'error',
    });
  }

  if (!invoice.billTo.name.trim()) {
    issues.push({
      field: 'billTo.name',
      message: 'Bill To party name is required.',
      severity: 'error',
    });
  }

  if (invoice.items.length === 0) {
    issues.push({
      field: 'items',
      message: 'Add at least one line item.',
      severity: 'error',
    });
  } else {
    invoice.items.forEach((item, idx) => {
      if (!item.description.trim()) {
        issues.push({
          field: `items.${idx}.description`,
          message: `Item #${idx + 1} needs a description.`,
          severity: 'error',
        });
      }
      if (item.quantity <= 0) {
        issues.push({
          field: `items.${idx}.quantity`,
          message: `Item #${idx + 1} quantity must be greater than 0.`,
          severity: 'error',
        });
      }
      if (item.rate < 0) {
        issues.push({
          field: `items.${idx}.rate`,
          message: `Item #${idx + 1} rate cannot be negative.`,
          severity: 'error',
        });
      }
    });
  }

  if (invoice.company.gstin.trim() && !isValidGSTIN(invoice.company.gstin)) {
    issues.push({
      field: 'company.gstin',
      message: 'Company GSTIN should be 15 characters (e.g. 27AABCS1429B1Z5).',
      severity: 'warning',
    });
  }

  if (invoice.billTo.gstin.trim() && !isValidGSTIN(invoice.billTo.gstin)) {
    issues.push({
      field: 'billTo.gstin',
      message: 'Bill To GSTIN should be 15 characters (e.g. 27AADCA4821K1Z8).',
      severity: 'warning',
    });
  }

  if (
    !invoice.shipToSameAsBillTo &&
    invoice.shipTo.gstin.trim() &&
    !isValidGSTIN(invoice.shipTo.gstin)
  ) {
    issues.push({
      field: 'shipTo.gstin',
      message: 'Ship To GSTIN should be 15 characters.',
      severity: 'warning',
    });
  }

  return issues;
}
