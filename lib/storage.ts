import type { CompanyProfile, InvoiceItem, InvoiceRecord } from './types';
import { getFinancialYearLabel, getNextInvoiceNumber } from './invoice-math';

const PROFILE_KEY = 'ledgerbill_company_profile_v1';
const INVOICES_KEY = 'ledgerbill_saved_invoices_v1';
const DRAFT_KEY = 'ledgerbill_active_draft_v1';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getDefaultCompanyProfile(): CompanyProfile {
  const fy = getFinancialYearLabel();
  return {
    name: 'Sharma Industrial Supplies Pvt. Ltd.',
    address: 'Plot 42, Sector 18, Industrial Area, Pune, Maharashtra - 411026',
    gstin: '27AABCS1429B1Z5',
    mobile: '+91 98201 44510',
    email: 'billing@sharmaindustrial.in',
    chequePayee: 'Sharma Industrial Supplies Pvt. Ltd.',
    defaultNote: 'Thanks for your business.',
    authorizedSignatory: 'Rajesh Sharma',
    invoicePrefix: `INV/${fy}/`,
  };
}

export function createSampleInvoice(profile?: CompanyProfile): InvoiceRecord {
  const p = profile ?? getDefaultCompanyProfile();
  const now = new Date().toISOString();
  const today = getTodayISO();

  return {
    id: createId('inv'),
    invoiceNumber: `${p.invoicePrefix}001`,
    invoiceDate: today,
    company: {
      name: p.name,
      address: p.address,
      gstin: p.gstin,
      mobile: p.mobile,
      email: p.email,
      logoDataUrl: p.logoDataUrl,
    },
    billTo: {
      name: 'Apex Engineering Works',
      address: 'Unit 7, MIDC Bhosari, Pimpri-Chinchwad, Pune - 411039',
      gstin: '27AADCA4821K1Z8',
      mobile: '+91 98500 77821',
    },
    shipToSameAsBillTo: true,
    shipTo: {
      name: 'Apex Engineering Works',
      address: 'Unit 7, MIDC Bhosari, Pimpri-Chinchwad, Pune - 411039',
      gstin: '27AADCA4821K1Z8',
      mobile: '+91 98500 77821',
    },
    items: [
      {
        id: 'item_1',
        description: 'Latex Powder Free Hand Gloves',
        hsnSac: '4015',
        quantity: 5,
        unit: 'Box',
        rate: 255,
        cgstPercent: 2.5,
        sgstPercent: 2.5,
      },
      {
        id: 'item_2',
        description: 'Industrial Safety Goggles (Clear Polycarbonate)',
        hsnSac: '9004',
        quantity: 10,
        unit: 'Pcs',
        rate: 180,
        cgstPercent: 2.5,
        sgstPercent: 2.5,
      },
    ],
    enableRounding: true,
    amountPaid: 0,
    note: p.defaultNote,
    thanksMessage: 'Thanks for your business.',
    chequePayee: p.chequePayee || p.name,
    authorizedSignatory: p.authorizedSignatory,
    signatureDataUrl: p.signatureDataUrl,
    createdAt: now,
    updatedAt: now,
  };
}

export function createBlankInvoice(
  profile: CompanyProfile,
  existingNumbers: string[]
): InvoiceRecord {
  const now = new Date().toISOString();
  const nextNumber = getNextInvoiceNumber(profile.invoicePrefix, existingNumbers);

  return {
    id: createId('inv'),
    invoiceNumber: nextNumber,
    invoiceDate: getTodayISO(),
    company: {
      name: profile.name,
      address: profile.address,
      gstin: profile.gstin,
      mobile: profile.mobile,
      email: profile.email,
      logoDataUrl: profile.logoDataUrl,
    },
    billTo: {
      name: '',
      address: '',
      gstin: '',
      mobile: '',
    },
    shipToSameAsBillTo: true,
    shipTo: {
      name: '',
      address: '',
      gstin: '',
      mobile: '',
    },
    items: [createEmptyLineItem()],
    enableRounding: true,
    amountPaid: 0,
    note: profile.defaultNote,
    thanksMessage: 'Thanks for your business.',
    chequePayee: profile.chequePayee || profile.name,
    authorizedSignatory: profile.authorizedSignatory,
    signatureDataUrl: profile.signatureDataUrl,
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyLineItem(): InvoiceItem {
  return {
    id: createId('item'),
    description: '',
    hsnSac: '',
    quantity: 1,
    unit: 'Nos',
    rate: 0,
    cgstPercent: 9,
    sgstPercent: 9,
  };
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadCompanyProfile(): CompanyProfile {
  if (!isBrowser()) return getDefaultCompanyProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return getDefaultCompanyProfile();
    const parsed = JSON.parse(raw) as Partial<CompanyProfile>;
    return {
      ...getDefaultCompanyProfile(),
      ...parsed,
    };
  } catch {
    return getDefaultCompanyProfile();
  }
}

export function saveCompanyProfile(profile: CompanyProfile): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Storage quota exceeded or disabled
  }
}

export function loadSavedInvoices(): InvoiceRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(INVOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveInvoicesList(invoices: InvoiceRecord[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  } catch {
    // Storage quota exceeded or disabled
  }
}

export function loadActiveDraft(): InvoiceRecord | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as InvoiceRecord;
  } catch {
    return null;
  }
}

export function saveActiveDraft(invoice: InvoiceRecord): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(invoice));
  } catch {
    // Storage quota exceeded or disabled
  }
}
