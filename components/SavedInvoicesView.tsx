'use client';

import { useMemo, useState } from 'react';
import { Copy, FilePlus2, Search, Trash2, ArrowUpRight } from 'lucide-react';
import type { InvoiceRecord } from '@/lib/types';
import {
  calculateInvoiceTotals,
  formatINR,
  formatInvoiceDate,
} from '@/lib/invoice-math';

interface SavedInvoicesViewProps {
  invoices: InvoiceRecord[];
  activeInvoiceId: string;
  onOpenInvoice: (invoice: InvoiceRecord) => void;
  onDuplicateInvoice: (invoice: InvoiceRecord) => void;
  onDeleteInvoice: (id: string) => void;
  onCreateNew: () => void;
}

export default function SavedInvoicesView({
  invoices,
  activeInvoiceId,
  onOpenInvoice,
  onDuplicateInvoice,
  onDeleteInvoice,
  onCreateNew,
}: SavedInvoicesViewProps) {
  const [query, setQuery] = useState('');

  const enriched = useMemo(() => {
    return invoices
      .map((inv) => ({
        invoice: inv,
        totals: calculateInvoiceTotals(inv.items, inv.enableRounding),
      }))
      .sort((a, b) => b.invoice.updatedAt.localeCompare(a.invoice.updatedAt));
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(({ invoice }) => {
      return (
        invoice.invoiceNumber.toLowerCase().includes(q) ||
        invoice.billTo.name.toLowerCase().includes(q) ||
        invoice.billTo.gstin.toLowerCase().includes(q) ||
        invoice.invoiceDate.includes(q)
      );
    });
  }, [enriched, query]);

  const totalBilled = useMemo(
    () => enriched.reduce((sum, entry) => sum + entry.totals.grandTotal, 0),
    [enriched]
  );

  const totalGst = useMemo(
    () => enriched.reduce((sum, entry) => sum + entry.totals.totalTax, 0),
    [enriched]
  );

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E5EA]">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#111827]">
            Saved Invoices
          </h1>
          <p className="mt-1 text-[13.5px] text-[#4B5563]">
            All invoices are stored locally in your browser for quick reloading and reprinting.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3A47] rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          New Invoice
        </button>
      </div>

      {/* Summary metrics strip (single border container with clean dividers) */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E5EA] border border-[#E2E5EA] rounded-lg overflow-hidden bg-white">
        <div className="px-6 py-4">
          <div className="text-[12px] text-[#6B7280]">Invoices Saved</div>
          <div className="mt-1 text-[22px] font-semibold font-mono tabular-nums text-[#111827]">
            {invoices.length}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-[12px] text-[#6B7280]">Total Billed Value</div>
          <div className="mt-1 text-[22px] font-semibold font-mono tabular-nums text-[#111827]">
            ₹ {formatINR(totalBilled)}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-[12px] text-[#6B7280]">Total GST (CGST + SGST)</div>
          <div className="mt-1 text-[22px] font-semibold font-mono tabular-nums text-[#111827]">
            ₹ {formatINR(totalGst)}
          </div>
        </div>
      </div>

      {/* Search bar */}
      {invoices.length > 0 ? (
        <div className="mt-6 mb-4 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="h-4 w-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by invoice no., party, or GSTIN..."
              aria-label="Search saved invoices"
              className="w-full bg-white border border-[#D1D5DB] rounded-md pl-9 pr-3 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C5C] transition-colors"
            />
          </div>
          <div className="text-[12.5px] text-[#6B7280] tabular-nums whitespace-nowrap">
            {filtered.length} of {invoices.length} shown
          </div>
        </div>
      ) : null}

      {/* Table or Empty State */}
      {invoices.length === 0 ? (
        <div className="mt-6 bg-white border border-[#E2E5EA] rounded-lg px-6 py-16 text-center">
          <h2 className="text-[16px] font-semibold text-[#111827]">
            No saved invoices yet
          </h2>
          <p className="mt-1.5 text-[13.5px] text-[#6B7280] max-w-md mx-auto">
            Click &ldquo;Save&rdquo; in the editor to keep a copy of any Tax Invoice here so you can reopen, duplicate, or reprint it anytime.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-[#0F4C5C] bg-[#EDF4F6] hover:bg-[#DFECEF] rounded-md transition-colors"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Create Your First Invoice
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E5EA] rounded-lg px-6 py-12 text-center">
          <p className="text-[14px] text-[#4B5563]">
            No invoices match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 text-[13px] font-semibold text-[#0F4C5C] hover:underline"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E5EA] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[12px] font-semibold text-[#4B5563]">
                  <th className="py-3 px-4 whitespace-nowrap">Invoice No.</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">Bill To Party</th>
                  <th className="py-3 px-4 whitespace-nowrap">GSTIN</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Subtotal
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Total (₹)
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-[13px]">
                {filtered.map(({ invoice, totals }) => {
                  const isActive = invoice.id === activeInvoiceId;
                  return (
                    <tr
                      key={invoice.id}
                      className={`hover:bg-[#F9FAFB] transition-colors ${
                        isActive ? 'bg-[#EDF4F6]/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#111827] whitespace-nowrap">
                        {invoice.invoiceNumber}
                        {isActive ? (
                          <span className="ml-2 font-sans text-[11px] font-medium text-[#0F4C5C]">
                            · Open
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#4B5563] whitespace-nowrap">
                        {formatInvoiceDate(invoice.invoiceDate)}
                      </td>
                      <td className="py-3 px-4 text-[#111827] font-medium">
                        {invoice.billTo.name || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#4B5563] whitespace-nowrap">
                        {invoice.billTo.gstin || 'Unregistered'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4B5563] whitespace-nowrap">
                        {formatINR(totals.subtotal)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#111827] whitespace-nowrap">
                        {formatINR(totals.grandTotal)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenInvoice(invoice)}
                            aria-label={`Open invoice ${invoice.invoiceNumber}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium text-[#0F4C5C] hover:bg-[#EDF4F6] rounded transition-colors"
                          >
                            Open
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateInvoice(invoice)}
                            aria-label={`Duplicate invoice ${invoice.invoiceNumber}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteInvoice(invoice.id)}
                            aria-label={`Delete invoice ${invoice.invoiceNumber}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
