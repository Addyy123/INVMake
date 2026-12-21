'use client';

import { Plus, Trash2, Copy } from 'lucide-react';
import type { InvoiceItem, InvoiceRecord } from '@/lib/types';
import { createEmptyLineItem } from '@/lib/storage';
import { calculateLineItem, formatINR, isValidGSTIN } from '@/lib/invoice-math';

const GST_SLABS = [
  { label: '0%', total: 0, half: 0 },
  { label: '5% (2.5 + 2.5)', total: 5, half: 2.5 },
  { label: '12% (6 + 6)', total: 12, half: 6 },
  { label: '18% (9 + 9)', total: 18, half: 9 },
  { label: '28% (14 + 14)', total: 28, half: 14 },
];

const UNIT_OPTIONS = ['Nos', 'Pcs', 'Set', 'Box', 'Kg', 'Mtr', 'Hrs', 'Job'];

interface InvoiceEditorProps {
  invoice: InvoiceRecord;
  onChange: (updated: InvoiceRecord) => void;
}

const labelClass = 'block text-[12px] font-medium text-[#374151] mb-1';
const inputClass =
  'w-full bg-white border border-[#D1D5DB] rounded-md px-2.5 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C5C] focus:ring-0 transition-colors';
const monoInputClass = `${inputClass} font-mono tabular-nums`;

export default function InvoiceEditor({
  invoice,
  onChange,
}: InvoiceEditorProps) {
  const updateField = <K extends keyof InvoiceRecord>(
    key: K,
    value: InvoiceRecord[K]
  ) => {
    onChange({
      ...invoice,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateCompany = (
    patch: Partial<InvoiceRecord['company']>
  ) => {
    const nextName = patch.name !== undefined ? patch.name : invoice.company.name;
    const syncPayee =
      patch.name !== undefined &&
      (invoice.chequePayee === '' || invoice.chequePayee === invoice.company.name);

    onChange({
      ...invoice,
      company: { ...invoice.company, ...patch },
      chequePayee: syncPayee ? nextName : invoice.chequePayee,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateBillTo = (patch: Partial<InvoiceRecord['billTo']>) => {
    onChange({
      ...invoice,
      billTo: { ...invoice.billTo, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateShipTo = (patch: Partial<InvoiceRecord['shipTo']>) => {
    onChange({
      ...invoice,
      shipTo: { ...invoice.shipTo, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateItem = (id: string, patch: Partial<InvoiceItem>) => {
    onChange({
      ...invoice,
      items: invoice.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  const addItem = () => {
    onChange({
      ...invoice,
      items: [...invoice.items, createEmptyLineItem()],
      updatedAt: new Date().toISOString(),
    });
  };

  const duplicateItem = (item: InvoiceItem) => {
    const clone: InvoiceItem = {
      ...item,
      id: createEmptyLineItem().id,
    };
    onChange({
      ...invoice,
      items: [...invoice.items, clone],
      updatedAt: new Date().toISOString(),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      ...invoice,
      items: invoice.items.filter((item) => item.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const companyGstinInvalid =
    invoice.company.gstin.trim().length > 0 &&
    !isValidGSTIN(invoice.company.gstin);

  const billToGstinInvalid =
    invoice.billTo.gstin.trim().length > 0 &&
    !isValidGSTIN(invoice.billTo.gstin);

  return (
    <div className="bg-white border border-[#E2E5EA] rounded-lg divide-y divide-[#E5E7EB]">
      {/* Section 1: Invoice Meta */}
      <section className="p-5">
        <h2 className="text-[14px] font-semibold text-[#111827] mb-3.5">
          Invoice Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="invoice-number" className={labelClass}>
              Invoice Number
            </label>
            <input
              id="invoice-number"
              type="text"
              value={invoice.invoiceNumber}
              onChange={(e) => updateField('invoiceNumber', e.target.value)}
              placeholder="INV/2026-27/001"
              className={monoInputClass}
            />
          </div>
          <div>
            <label htmlFor="invoice-date" className={labelClass}>
              Invoice Date
            </label>
            <input
              id="invoice-date"
              type="date"
              value={invoice.invoiceDate}
              onChange={(e) => updateField('invoiceDate', e.target.value)}
              className={monoInputClass}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Your Company Details */}
      <section className="p-5">
        <h2 className="text-[14px] font-semibold text-[#111827] mb-3.5">
          Your Business Details
        </h2>
        <div className="space-y-3.5">
          <div>
            <label htmlFor="company-name" className={labelClass}>
              Company Name
            </label>
            <input
              id="company-name"
              type="text"
              value={invoice.company.name}
              onChange={(e) => updateCompany({ name: e.target.value })}
              placeholder="Enter your company name"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="company-address" className={labelClass}>
              Office Address
            </label>
            <textarea
              id="company-address"
              rows={2}
              value={invoice.company.address}
              onChange={(e) => updateCompany({ address: e.target.value })}
              placeholder="Street, Area, City, State, PIN Code"
              className={`${inputClass} resize-y`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="company-gstin" className={labelClass}>
                Your GSTIN
              </label>
              <input
                id="company-gstin"
                type="text"
                maxLength={15}
                value={invoice.company.gstin}
                onChange={(e) =>
                  updateCompany({ gstin: e.target.value.toUpperCase() })
                }
                placeholder="27AABCS1429B1Z5"
                className={`${monoInputClass} uppercase`}
              />
              {companyGstinInvalid ? (
                <p className="mt-1 text-[11px] text-[#B45309]">
                  Expected 15-character GSTIN format
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="company-mobile" className={labelClass}>
                Mobile Number
              </label>
              <input
                id="company-mobile"
                type="tel"
                value={invoice.company.mobile}
                onChange={(e) => updateCompany({ mobile: e.target.value })}
                placeholder="+91 98201 44510"
                className={monoInputClass}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Bill To / Ship To */}
      <section className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Bill To Details
          </h2>
          <label className="flex items-center gap-2 text-[12px] text-[#4B5563] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!invoice.shipToSameAsBillTo}
              onChange={(e) => {
                const separate = e.target.checked;
                onChange({
                  ...invoice,
                  shipToSameAsBillTo: !separate,
                  shipTo:
                    separate && !invoice.shipTo.name.trim()
                      ? { ...invoice.billTo }
                      : invoice.shipTo,
                  updatedAt: new Date().toISOString(),
                });
              }}
              className="h-4 w-4 accent-[#0F4C5C] rounded border-[#D1D5DB]"
            />
            Different Ship To
          </label>
        </div>

        <div className="space-y-3.5">
          <div>
            <label htmlFor="billto-name" className={labelClass}>
              Party / Customer Name
            </label>
            <input
              id="billto-name"
              type="text"
              value={invoice.billTo.name}
              onChange={(e) => updateBillTo({ name: e.target.value })}
              placeholder="Client company or person name"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="billto-gstin" className={labelClass}>
                Party GSTIN
              </label>
              <input
                id="billto-gstin"
                type="text"
                maxLength={15}
                value={invoice.billTo.gstin}
                onChange={(e) =>
                  updateBillTo({ gstin: e.target.value.toUpperCase() })
                }
                placeholder="27AADCA4821K1Z8"
                className={`${monoInputClass} uppercase`}
              />
              {billToGstinInvalid ? (
                <p className="mt-1 text-[11px] text-[#B45309]">
                  Expected 15-character GSTIN format
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="billto-mobile" className={labelClass}>
                Party Mobile (optional)
              </label>
              <input
                id="billto-mobile"
                type="tel"
                value={invoice.billTo.mobile ?? ''}
                onChange={(e) => updateBillTo({ mobile: e.target.value })}
                placeholder="+91 98500 77821"
                className={monoInputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="billto-address" className={labelClass}>
              Address (optional)
            </label>
            <textarea
              id="billto-address"
              rows={2}
              value={invoice.billTo.address}
              onChange={(e) => updateBillTo({ address: e.target.value })}
              placeholder="Billing address"
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>

        {!invoice.shipToSameAsBillTo ? (
          <div className="mt-5 pt-4 border-t border-[#E5E7EB] space-y-3.5">
            <h3 className="text-[13px] font-semibold text-[#111827]">
              Ship To Details
            </h3>
            <div>
              <label htmlFor="shipto-name" className={labelClass}>
                Consignee Name
              </label>
              <input
                id="shipto-name"
                type="text"
                value={invoice.shipTo.name}
                onChange={(e) => updateShipTo({ name: e.target.value })}
                placeholder="Shipping recipient name"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="shipto-gstin" className={labelClass}>
                  Ship To GSTIN
                </label>
                <input
                  id="shipto-gstin"
                  type="text"
                  maxLength={15}
                  value={invoice.shipTo.gstin}
                  onChange={(e) =>
                    updateShipTo({ gstin: e.target.value.toUpperCase() })
                  }
                  placeholder="27AADCA4821K1Z8"
                  className={`${monoInputClass} uppercase`}
                />
              </div>
              <div>
                <label htmlFor="shipto-mobile" className={labelClass}>
                  Mobile (optional)
                </label>
                <input
                  id="shipto-mobile"
                  type="tel"
                  value={invoice.shipTo.mobile ?? ''}
                  onChange={(e) => updateShipTo({ mobile: e.target.value })}
                  placeholder="+91"
                  className={monoInputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="shipto-address" className={labelClass}>
                Shipping Address
              </label>
              <textarea
                id="shipto-address"
                rows={2}
                value={invoice.shipTo.address}
                onChange={(e) => updateShipTo({ address: e.target.value })}
                placeholder="Delivery location address"
                className={`${inputClass} resize-y`}
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Section 4: Line Items */}
      <section className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Items ({invoice.items.length})
          </h2>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#0F4C5C] bg-[#EDF4F6] hover:bg-[#DFECEF] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {invoice.items.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-[#6B7280]">
              No line items yet. Click &ldquo;Add Item&rdquo; to start.
            </div>
          ) : (
            invoice.items.map((item, idx) => {
              const calc = calculateLineItem(item);
              const totalGst = item.cgstPercent + item.sgstPercent;
              const matchedSlab = GST_SLABS.find(
                (s) => Math.abs(s.total - totalGst) < 0.01 && item.cgstPercent === item.sgstPercent
              );

              return (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#4B5563]">
                      Item {idx + 1}
                      <span className="mx-1.5 text-[#D1D5DB]">·</span>
                      <span className="font-mono tabular-nums font-medium text-[#111827]">
                        Amount ₹ {formatINR(calc.taxableAmount)}
                      </span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateItem(item)}
                        aria-label={`Duplicate item ${idx + 1}`}
                        className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Delete item ${idx + 1}`}
                        className="p-1.5 text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`item-desc-${item.id}`}
                      className={labelClass}
                    >
                      Description
                    </label>
                    <input
                      id={`item-desc-${item.id}`}
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        updateItem(item.id, { description: e.target.value })
                      }
                      placeholder="Product or service name"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label
                        htmlFor={`item-hsn-${item.id}`}
                        className={labelClass}
                      >
                        HSN / SAC
                      </label>
                      <input
                        id={`item-hsn-${item.id}`}
                        type="text"
                        value={item.hsnSac}
                        onChange={(e) =>
                          updateItem(item.id, { hsnSac: e.target.value })
                        }
                        placeholder="8481"
                        className={monoInputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`item-qty-${item.id}`}
                        className={labelClass}
                      >
                        Qty
                      </label>
                      <input
                        id={`item-qty-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, {
                            quantity: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={monoInputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`item-unit-${item.id}`}
                        className={labelClass}
                      >
                        Unit
                      </label>
                      <select
                        id={`item-unit-${item.id}`}
                        value={item.unit}
                        onChange={(e) =>
                          updateItem(item.id, { unit: e.target.value })
                        }
                        className={inputClass}
                      >
                        {UNIT_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor={`item-rate-${item.id}`}
                        className={labelClass}
                      >
                        Rate (₹)
                      </label>
                      <input
                        id={`item-rate-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={item.rate}
                        onChange={(e) =>
                          updateItem(item.id, {
                            rate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={monoInputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor={`item-gst-${item.id}`}
                        className={labelClass}
                      >
                        GST Slab
                      </label>
                      <select
                        id={`item-gst-${item.id}`}
                        value={matchedSlab ? String(matchedSlab.total) : 'custom'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'custom') return;
                          const slab = GST_SLABS.find((s) => String(s.total) === val);
                          if (slab) {
                            updateItem(item.id, {
                              cgstPercent: slab.half,
                              sgstPercent: slab.half,
                            });
                          }
                        }}
                        className={inputClass}
                      >
                        {GST_SLABS.map((s) => (
                          <option key={s.total} value={String(s.total)}>
                            {s.label}
                          </option>
                        ))}
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor={`item-cgst-${item.id}`}
                        className={labelClass}
                      >
                        CGST % (₹ {formatINR(calc.cgstAmount)})
                      </label>
                      <input
                        id={`item-cgst-${item.id}`}
                        type="number"
                        min="0"
                        max="50"
                        step="0.25"
                        value={item.cgstPercent}
                        onChange={(e) =>
                          updateItem(item.id, {
                            cgstPercent: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={monoInputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`item-sgst-${item.id}`}
                        className={labelClass}
                      >
                        SGST % (₹ {formatINR(calc.sgstAmount)})
                      </label>
                      <input
                        id={`item-sgst-${item.id}`}
                        type="number"
                        min="0"
                        max="50"
                        step="0.25"
                        value={item.sgstPercent}
                        onChange={(e) =>
                          updateItem(item.id, {
                            sgstPercent: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={monoInputClass}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Section 5: Summary Options, Notes, Cheque Payee & Signatory */}
      <section className="p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Payment, Notes & Signatory
          </h2>
          <label className="flex items-center gap-2 text-[12px] text-[#4B5563] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={invoice.enableRounding}
              onChange={(e) => updateField('enableRounding', e.target.checked)}
              className="h-4 w-4 accent-[#0F4C5C] rounded border-[#D1D5DB]"
            />
            Round off total
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="cheque-payee" className={labelClass}>
              Cheque / DD should be drawn in favour of
            </label>
            <input
              id="cheque-payee"
              type="text"
              value={invoice.chequePayee}
              onChange={(e) => updateField('chequePayee', e.target.value)}
              placeholder="Company name on cheque"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="amount-paid" className={labelClass}>
              Advance / Amount Paid (₹)
            </label>
            <input
              id="amount-paid"
              type="number"
              min="0"
              step="any"
              value={invoice.amountPaid ?? 0}
              onChange={(e) =>
                updateField('amountPaid', parseFloat(e.target.value) || 0)
              }
              placeholder="0.00"
              className={monoInputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="invoice-note" className={labelClass}>
            Note / Terms
          </label>
          <textarea
            id="invoice-note"
            rows={3}
            value={invoice.note}
            onChange={(e) => updateField('note', e.target.value)}
            placeholder="Payment terms, bank details, or jurisdiction note"
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="thanks-msg" className={labelClass}>
              Closing Message
            </label>
            <input
              id="thanks-msg"
              type="text"
              value={invoice.thanksMessage}
              onChange={(e) => updateField('thanksMessage', e.target.value)}
              placeholder="Thanks for your business"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="signatory-name" className={labelClass}>
              Authorized Signatory Name
            </label>
            <input
              id="signatory-name"
              type="text"
              value={invoice.authorizedSignatory}
              onChange={(e) =>
                updateField('authorizedSignatory', e.target.value)
              }
              placeholder="Proprietor / Director name"
              className={inputClass}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
