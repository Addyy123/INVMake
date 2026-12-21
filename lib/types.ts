export interface CompanyProfile {
  name: string;
  address: string;
  gstin: string;
  mobile: string;
  email?: string;
  chequePayee: string;
  defaultNote: string;
  authorizedSignatory: string;
  invoicePrefix: string;
  logoDataUrl?: string;
  signatureDataUrl?: string;
}

export interface PartyDetails {
  name: string;
  address: string;
  gstin: string;
  mobile?: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  hsnSac: string;
  quantity: number;
  unit: string;
  rate: number;
  /** Combined GST rate (%) split equally into CGST (rate/2) and SGST (rate/2) */
  cgstPercent: number;
  sgstPercent: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  invoiceDate: string; // YYYY-MM-DD
  company: {
    name: string;
    address: string;
    gstin: string;
    mobile: string;
    email?: string;
    logoDataUrl?: string;
  };
  billTo: PartyDetails;
  shipToSameAsBillTo: boolean;
  shipTo: PartyDetails;
  items: InvoiceItem[];
  enableRounding: boolean;
  amountPaid?: number;
  note: string;
  thanksMessage: string;
  chequePayee: string;
  authorizedSignatory: string;
  signatureDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LineItemCalculated {
  id: string;
  taxableAmount: number;
  cgstPercent: number;
  cgstAmount: number;
  sgstPercent: number;
  sgstAmount: number;
  totalTax: number;
  totalAmount: number;
}

export interface TaxSlabSummary {
  cgstPercent: number;
  sgstPercent: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
}

export interface InvoiceCalculations {
  lines: LineItemCalculated[];
  subtotal: number;
  totalCgst: number;
  totalSgst: number;
  totalTax: number;
  rawTotal: number;
  rounding: number;
  grandTotal: number;
  amountInWords: string;
  taxBreakup: TaxSlabSummary[];
}

export interface ValidationIssue {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}
