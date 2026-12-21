'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Printer,
  Download,
  Save,
  FilePlus2,
  Check,
  AlertCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CompanyProfile, InvoiceRecord } from '@/lib/types';
import {
  calculateInvoiceTotals,
  getNextInvoiceNumber,
  validateInvoice,
} from '@/lib/invoice-math';
import { downloadInvoicePdf } from '@/lib/generate-pdf';
import {
  createBlankInvoice,
  createId,
  createSampleInvoice,
  getDefaultCompanyProfile,
  loadActiveDraft,
  loadCompanyProfile,
  loadSavedInvoices,
  saveActiveDraft,
  saveCompanyProfile,
  saveInvoicesList,
} from '@/lib/storage';
import InvoiceEditor from './InvoiceEditor';
import InvoicePreview from './InvoicePreview';
import SavedInvoicesView from './SavedInvoicesView';
import CompanyProfileView from './CompanyProfileView';

type ActiveTab = 'editor' | 'history' | 'profile';
type MobilePane = 'edit' | 'preview';

export default function InvoiceWorkspace() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');
  const [mobilePane, setMobilePane] = useState<MobilePane>('edit');

  const [profile, setProfile] = useState<CompanyProfile>(() =>
    getDefaultCompanyProfile()
  );
  const [invoice, setInvoice] = useState<InvoiceRecord>(() =>
    createSampleInvoice(getDefaultCompanyProfile())
  );
  const [savedInvoices, setSavedInvoices] = useState<InvoiceRecord[]>([]);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Hydrate persisted state from localStorage after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loadedProfile = loadCompanyProfile();
      const loadedInvoices = loadSavedInvoices();
      const loadedDraft = loadActiveDraft();

      setProfile(loadedProfile);
      setSavedInvoices(loadedInvoices);
      if (loadedDraft) {
        setInvoice(loadedDraft);
      } else {
        setInvoice(createSampleInvoice(loadedProfile));
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Auto-persist draft edits once hydrated
  useEffect(() => {
    if (!hydrated) return;
    saveActiveDraft(invoice);
  }, [hydrated, invoice]);

  const calculations = useMemo(
    () => calculateInvoiceTotals(invoice.items, invoice.enableRounding),
    [invoice.items, invoice.enableRounding]
  );

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const handleSaveInvoice = () => {
    const issues = validateInvoice(invoice);
    const errors = issues.filter((i) => i.severity === 'error');
    if (errors.length > 0) {
      showFeedback('error', errors[0].message);
      setActiveTab('editor');
      setMobilePane('edit');
      return;
    }

    const updatedRecord: InvoiceRecord = {
      ...invoice,
      updatedAt: new Date().toISOString(),
    };

    const nextList = [
      updatedRecord,
      ...savedInvoices.filter((item) => item.id !== updatedRecord.id),
    ];
    setInvoice(updatedRecord);
    setSavedInvoices(nextList);
    saveInvoicesList(nextList);
    showFeedback(
      'success',
      `Saved invoice ${updatedRecord.invoiceNumber}.`
    );
  };

  const handleNewInvoice = () => {
    const existingNums = [
      ...savedInvoices.map((s) => s.invoiceNumber),
      invoice.invoiceNumber,
    ];
    const nextInvoice = createBlankInvoice(profile, existingNums);
    setInvoice(nextInvoice);
    setActiveTab('editor');
    setMobilePane('edit');
    showFeedback('success', `Started new invoice ${nextInvoice.invoiceNumber}.`);
  };

  const handleOpenInvoice = (record: InvoiceRecord) => {
    setInvoice(record);
    setActiveTab('editor');
    setMobilePane('preview');
  };

  const handleDuplicateInvoice = (record: InvoiceRecord) => {
    const existingNums = savedInvoices.map((s) => s.invoiceNumber);
    const now = new Date().toISOString();
    const duplicated: InvoiceRecord = {
      ...record,
      id: createId('inv'),
      invoiceNumber: getNextInvoiceNumber(profile.invoicePrefix, existingNums),
      items: record.items.map((it) => ({ ...it, id: createId('item') })),
      createdAt: now,
      updatedAt: now,
    };
    setInvoice(duplicated);
    setActiveTab('editor');
    setMobilePane('edit');
    showFeedback(
      'success',
      `Duplicated as ${duplicated.invoiceNumber}.`
    );
  };

  const handleDeleteInvoice = (id: string) => {
    const nextList = savedInvoices.filter((item) => item.id !== id);
    setSavedInvoices(nextList);
    saveInvoicesList(nextList);
    showFeedback('success', 'Invoice removed from history.');
  };

  const handleSaveProfile = (
    nextProfile: CompanyProfile,
    applyToCurrent: boolean
  ) => {
    setProfile(nextProfile);
    saveCompanyProfile(nextProfile);
    if (applyToCurrent) {
      setInvoice((prev) => ({
        ...prev,
        company: {
          name: nextProfile.name,
          address: nextProfile.address,
          gstin: nextProfile.gstin,
          mobile: nextProfile.mobile,
          email: nextProfile.email,
          logoDataUrl: nextProfile.logoDataUrl,
        },
        chequePayee: nextProfile.chequePayee || nextProfile.name,
        note: nextProfile.defaultNote,
        authorizedSignatory: nextProfile.authorizedSignatory,
        signatureDataUrl: nextProfile.signatureDataUrl,
        updatedAt: new Date().toISOString(),
      }));
    }
    showFeedback('success', 'Company profile saved.');
  };

  const handleDownloadPdf = () => {
    const issues = validateInvoice(invoice);
    const errors = issues.filter((i) => i.severity === 'error');
    if (errors.length > 0) {
      showFeedback('error', errors[0].message);
      setActiveTab('editor');
      setMobilePane('edit');
      return;
    }

    setIsExportingPdf(true);
    try {
      const filename = downloadInvoicePdf(invoice, calculations);
      showFeedback('success', `Downloaded ${filename}`);
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : 'Unable to generate PDF.';
      showFeedback('error', detail);
    } finally {
      window.setTimeout(() => setIsExportingPdf(false), 250);
    }
  };

  const handlePrint = () => {
    const issues = validateInvoice(invoice);
    const errors = issues.filter((i) => i.severity === 'error');
    if (errors.length > 0) {
      showFeedback('error', errors[0].message);
      setActiveTab('editor');
      setMobilePane('edit');
      return;
    }
    const previousTitle = document.title;
    const safeInvNum = invoice.invoiceNumber
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, '-');
    document.title = safeInvNum ? `Tax-Invoice-${safeInvNum}` : 'Tax-Invoice';

    if (activeTab !== 'editor') {
      setActiveTab('editor');
      window.setTimeout(() => {
        window.print();
        window.setTimeout(() => {
          document.title = previousTitle;
        }, 300);
      }, 220);
      return;
    }

    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 300);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7]">
      {/* Top Bar Contract: 3 zones (Brand — Nav links — 1 primary action) */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-[#E2E5EA] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className="text-[15px] sm:text-[17px] font-bold tracking-tight text-[#0F4C5C] whitespace-nowrap shrink-0 cursor-pointer"
        >
          LedgerBill
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3.5 sm:gap-7 shrink-0"
        >
          {(
            [
              { id: 'editor', label: 'Editor', shortLabel: 'Editor' },
              {
                id: 'history',
                label: `Saved (${savedInvoices.length})`,
                shortLabel: `Saved`,
              },
              { id: 'profile', label: 'Company', shortLabel: 'Company' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative h-14 text-[12.5px] sm:text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0F4C5C]'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F4C5C]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isExportingPdf}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[12.5px] sm:text-[13px] font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isExportingPdf ? 'Preparing...' : 'Download PDF'}
          </span>
          <span className="sm:hidden">PDF</span>
        </button>
      </header>

      {/* Global feedback notification strip */}
      {feedback ? (
        <div
          role="status"
          className={`no-print border-b px-4 sm:px-6 lg:px-8 py-2 text-[12.5px] font-medium flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : 'bg-[#EDF4F6] border-[#C5DDE3] text-[#0F4C5C]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="flex-1 print-only-container">
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'editor' ? (
            <motion.div
              key="editor"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Workspace Toolbar */}
              <div className="no-print border-b border-[#E2E5EA] bg-[#FAFAFB] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[12.5px] text-[#4B5563] min-w-0">
                  <span className="font-mono font-semibold text-[#111827] truncate">
                    {invoice.invoiceNumber || 'Draft'}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1] hidden sm:inline">
                    ·
                  </span>
                  <span className="truncate hidden sm:inline">
                    {invoice.billTo.name || 'New Party'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Mobile Edit/Preview segmented switcher */}
                  <div
                    role="tablist"
                    aria-label="Invoice workspace view"
                    className="flex lg:hidden items-center bg-[#E5E7EB] p-0.5 rounded-md mr-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobilePane === 'edit'}
                      onClick={() => setMobilePane('edit')}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded whitespace-nowrap transition-colors ${
                        mobilePane === 'edit'
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobilePane === 'preview'}
                      onClick={() => setMobilePane('preview')}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded whitespace-nowrap transition-colors ${
                        mobilePane === 'preview'
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      Preview
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleNewInvoice}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    New
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveInvoice}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-[#0F4C5C] bg-[#EDF4F6] hover:bg-[#DFECEF] border border-[#0F4C5C]/20 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Invoice
                  </button>
                </div>
              </div>

              {/* Split Workspace: Editor (Left) + Live A4 Preview (Right) */}
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div
                  className={`no-print lg:col-span-5 ${
                    mobilePane === 'edit' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <InvoiceEditor invoice={invoice} onChange={setInvoice} />
                </div>

                <div
                  className={`print-only-container lg:col-span-7 lg:sticky lg:top-[76px] ${
                    mobilePane === 'preview' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="no-print mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[12px] text-[#6B7280]">
                    <span>A4 Print Preview · Live Tax Invoice</span>
                    <span className="font-mono tabular-nums text-[#374151]">
                      Taxable ₹{calculations.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · GST ₹{calculations.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <p className="no-print lg:hidden mb-2 text-[11px] text-[#6B7280]">
                    Scroll horizontally to inspect the full A4 invoice layout.
                  </p>
                  <div className="print-only-container overflow-x-auto pb-4">
                    <div className="min-w-[680px] lg:min-w-0">
                      <InvoicePreview
                        invoice={invoice}
                        calculations={calculations}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'history' ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="no-print"
            >
              <SavedInvoicesView
                invoices={savedInvoices}
                activeInvoiceId={invoice.id}
                onOpenInvoice={handleOpenInvoice}
                onDuplicateInvoice={handleDuplicateInvoice}
                onDeleteInvoice={handleDeleteInvoice}
                onCreateNew={handleNewInvoice}
              />
            </motion.div>
          ) : (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="no-print"
            >
              <CompanyProfileView
                profile={profile}
                onSave={handleSaveProfile}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
