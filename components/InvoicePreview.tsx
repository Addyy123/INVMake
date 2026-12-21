'use client';

import type { InvoiceCalculations, InvoiceRecord } from '@/lib/types';
import {
  formatINR,
  formatInvoiceDate,
  formatQty,
  formatRate,
  round2,
} from '@/lib/invoice-math';

interface InvoicePreviewProps {
  invoice: InvoiceRecord;
  calculations: InvoiceCalculations;
}

export default function InvoicePreview({
  invoice,
  calculations,
}: InvoicePreviewProps) {
  const showShipToSeparately = !invoice.shipToSameAsBillTo;
  const effectiveCompanyName = invoice.company.name.trim() || 'YOUR COMPANY NAME';
  const effectiveChequePayee =
    invoice.chequePayee.trim() || effectiveCompanyName;
  const lineMap = new Map(calculations.lines.map((l) => [l.id, l]));

  const singleSlab =
    calculations.taxBreakup.length === 1 ? calculations.taxBreakup[0] : null;
  const cgstLabel = singleSlab
    ? `CGST (${formatRate(singleSlab.cgstPercent)})`
    : 'CGST';
  const sgstLabel = singleSlab
    ? `SGST (${formatRate(singleSlab.sgstPercent)})`
    : 'SGST';

  const paidAmount = Math.max(0, Number(invoice.amountPaid) || 0);
  const balanceDue = round2(Math.max(0, calculations.grandTotal - paidAmount));

  const borderColor = 'border-[#64748B]';

  // Avoid duplicating "Thanks for your business." if note already contains it verbatim
  const trimmedNote = invoice.note.trim();
  const trimmedThanks = invoice.thanksMessage.trim();
  const showThanksLine =
    trimmedThanks.length > 0 &&
    !trimmedNote.toLowerCase().includes(trimmedThanks.toLowerCase().replace(/\.$/, ''));

  return (
    <article
      aria-label="Tax Invoice Preview"
      data-testid="invoice-preview-sheet"
      className={`invoice-sheet border ${borderColor} rounded-none bg-white text-[#000000] shadow-[0_1px_3px_rgba(15,23,42,0.06)] text-[12px] leading-snug`}
    >
      {/* Row 1: Company Name, Address, GSTIN (Left) + TAX INVOICE (Right) */}
      <div
        className={`border-b ${borderColor} px-4 py-3.5 flex items-start justify-between gap-4`}
      >
        <div className="flex items-start gap-3 min-w-0">
          {invoice.company.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={invoice.company.logoDataUrl}
              alt={`${effectiveCompanyName} logo`}
              className="h-12 w-12 object-contain shrink-0 bg-white"
            />
          ) : null}
          <div className="min-w-0">
            <h1 className="text-[19px] font-bold tracking-[0.01em] text-[#000000] leading-tight uppercase break-words">
              {effectiveCompanyName}
            </h1>
            <p className="mt-1 text-[11.5px] text-[#111827] leading-snug whitespace-pre-line break-words max-w-[380px]">
              {invoice.company.address.trim() || 'Office Address'}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#111827]">
              GSTIN{' '}
              <span className="font-mono tracking-[0.01em]">
                {invoice.company.gstin.trim().toUpperCase() || '—'}
              </span>
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right self-center">
          <h2 className="text-[28px] sm:text-[32px] font-normal tracking-[0.02em] text-[#000000] leading-none whitespace-nowrap">
            TAX INVOICE
          </h2>
        </div>
      </div>

      {/* Row 2: Invoice No. & Date (Left) | Mob No (Right) */}
      <div
        className={`border-b ${borderColor} grid grid-cols-2 divide-x divide-[#64748B] text-[12px]`}
      >
        <div className="px-4 py-2.5 space-y-1">
          <div className="grid grid-cols-[120px_12px_1fr] items-baseline">
            <span className="text-[#111827]">Invoice No.</span>
            <span className="font-bold">:</span>
            <span className="font-bold font-mono tabular-nums text-[#000000] break-all">
              {invoice.invoiceNumber.trim() || '—'}
            </span>
          </div>
          <div className="grid grid-cols-[120px_12px_1fr] items-baseline">
            <span className="text-[#111827]">Invoice Date</span>
            <span className="font-bold">:</span>
            <span className="font-bold font-mono tabular-nums text-[#000000]">
              {formatInvoiceDate(invoice.invoiceDate)}
            </span>
          </div>
        </div>

        <div className="px-4 py-2.5 space-y-1">
          <div className="grid grid-cols-[96px_12px_1fr] items-baseline">
            <span className="text-[#111827]">Mob No</span>
            <span className="font-bold">:</span>
            <span className="font-bold font-mono tabular-nums text-[#000000]">
              {invoice.company.mobile.trim() || '—'}
            </span>
          </div>
          {invoice.company.email?.trim() ? (
            <div className="grid grid-cols-[96px_12px_1fr] items-baseline">
              <span className="text-[#111827]">Email</span>
              <span className="font-bold">:</span>
              <span className="text-[#000000] truncate">
                {invoice.company.email.trim()}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Row 3: Bill To / Ship To Header Strip */}
      <div
        className={`border-b ${borderColor} grid grid-cols-2 ${
          showShipToSeparately ? 'divide-x divide-[#64748B]' : ''
        } text-[12px] font-bold text-[#000000]`}
      >
        <div className="px-4 py-1.5">Bill To</div>
        {showShipToSeparately ? (
          <div className="px-4 py-1.5">Ship To</div>
        ) : null}
      </div>

      {/* Row 4: Party Details Split Box (Right stays empty unless separate Ship To is enabled) */}
      <div
        className={`border-b ${borderColor} grid grid-cols-2 divide-x divide-[#64748B] min-h-[112px]`}
      >
        <div className="px-4 py-3 flex flex-col justify-between gap-4">
          <div className="text-[13px] font-bold text-[#000000] leading-snug uppercase break-words">
            <div>{invoice.billTo.name.trim() || 'RECIPIENT / PARTY NAME'}</div>
            {invoice.billTo.address.trim() ? (
              <div className="whitespace-pre-line font-bold mt-0.5">
                {invoice.billTo.address.trim()}
              </div>
            ) : null}
          </div>
          <div className="text-[12px] font-bold text-[#000000] space-y-0.5">
            <div>
              GSTIN -{' '}
              <span className="font-mono">
                {invoice.billTo.gstin.trim().toUpperCase() || 'UNREGISTERED'}
              </span>
            </div>
            {invoice.billTo.mobile?.trim() ? (
              <div className="font-normal text-[11.5px]">
                Mob: <span className="font-mono tabular-nums">{invoice.billTo.mobile.trim()}</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="px-4 py-3 flex flex-col justify-between gap-4">
          {showShipToSeparately ? (
            <>
              <div className="text-[13px] font-bold text-[#000000] leading-snug uppercase break-words">
                <div>
                  {invoice.shipTo.name.trim() ||
                    invoice.billTo.name.trim() ||
                    'SHIPPING PARTY NAME'}
                </div>
                {invoice.shipTo.address.trim() ? (
                  <div className="whitespace-pre-line font-bold mt-0.5">
                    {invoice.shipTo.address.trim()}
                  </div>
                ) : null}
              </div>
              <div className="text-[12px] font-bold text-[#000000] space-y-0.5">
                <div>
                  GSTIN -{' '}
                  <span className="font-mono">
                    {invoice.shipTo.gstin.trim().toUpperCase() || '—'}
                  </span>
                </div>
                {invoice.shipTo.mobile?.trim() ? (
                  <div className="font-normal text-[11.5px]">
                    Mob:{' '}
                    <span className="font-mono tabular-nums">
                      {invoice.shipTo.mobile.trim()}
                    </span>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div aria-hidden="true" />
          )}
        </div>
      </div>

      {/* Row 5: Line Items Table with Grouped CGST (% | Amt) and SGST (% | Amt) Headers */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse table-fixed text-[11.5px]">
          <colgroup>
            <col className="w-[4.5%]" />
            <col className="w-[26.5%]" />
            <col className="w-[10%]" />
            <col className="w-[9.5%]" />
            <col className="w-[10%]" />
            <col className="w-[6.5%]" />
            <col className="w-[8.5%]" />
            <col className="w-[6.5%]" />
            <col className="w-[8.5%]" />
            <col className="w-[9.5%]" />
          </colgroup>
          <thead>
            <tr className="text-[#000000] font-bold">
              <th
                rowSpan={2}
                className={`border-b border-r ${borderColor} py-2 px-1 text-center align-middle`}
              >
                #
              </th>
              <th
                rowSpan={2}
                className={`border-b border-r ${borderColor} py-2 px-2.5 text-left align-middle`}
              >
                Item &amp; Description
              </th>
              <th
                rowSpan={2}
                className={`border-b border-r ${borderColor} py-2 px-1 text-center align-middle leading-tight`}
              >
                HSN
                <br />
                /SAC
              </th>
              <th
                rowSpan={2}
                className={`border-b border-r ${borderColor} py-2 px-1.5 text-center align-middle`}
              >
                Qty
              </th>
              <th
                rowSpan={2}
                className={`border-b border-r ${borderColor} py-2 px-2 text-center align-middle`}
              >
                Rate
              </th>
              <th
                colSpan={2}
                className={`border-b border-r ${borderColor} py-1 px-1 text-center align-middle`}
              >
                CGST
              </th>
              <th
                colSpan={2}
                className={`border-b border-r ${borderColor} py-1 px-1 text-center align-middle`}
              >
                SGST
              </th>
              <th
                rowSpan={2}
                className={`border-b ${borderColor} py-2 px-2 text-center align-middle`}
              >
                Amount
              </th>
            </tr>
            <tr className="text-[#000000] font-bold">
              <th
                className={`border-b border-r ${borderColor} py-1 px-1 text-center`}
              >
                %
              </th>
              <th
                className={`border-b border-r ${borderColor} py-1 px-1.5 text-center`}
              >
                Amt
              </th>
              <th
                className={`border-b border-r ${borderColor} py-1 px-1 text-center`}
              >
                %
              </th>
              <th
                className={`border-b border-r ${borderColor} py-1 px-1.5 text-center`}
              >
                Amt
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className={`border-b ${borderColor} py-8 px-4 text-center text-[#64748B] italic`}
                >
                  No items added yet.
                </td>
              </tr>
            ) : (
              invoice.items.map((item, idx) => {
                const calc = lineMap.get(item.id);
                return (
                  <tr key={item.id} className="align-top text-[#000000]">
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1 text-center font-mono tabular-nums`}
                    >
                      {idx + 1}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-2.5 text-left break-words`}
                    >
                      {item.description.trim() || `Item #${idx + 1}`}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1 text-center font-mono tabular-nums break-all`}
                    >
                      {item.hsnSac.trim()}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1.5 text-left font-mono tabular-nums whitespace-nowrap`}
                    >
                      {formatQty(item.quantity)}
                      {item.unit.trim() ? (
                        <span className="font-sans"> {item.unit.trim()}</span>
                      ) : null}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-2 text-right font-mono tabular-nums`}
                    >
                      {formatINR(item.rate)}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1 text-right font-mono tabular-nums`}
                    >
                      {formatRate(calc?.cgstPercent ?? item.cgstPercent)}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1.5 text-right font-mono tabular-nums`}
                    >
                      {formatINR(calc?.cgstAmount ?? 0)}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1 text-right font-mono tabular-nums`}
                    >
                      {formatRate(calc?.sgstPercent ?? item.sgstPercent)}
                    </td>
                    <td
                      className={`border-b border-r ${borderColor} py-2.5 px-1.5 text-right font-mono tabular-nums`}
                    >
                      {formatINR(calc?.sgstAmount ?? 0)}
                    </td>
                    <td
                      className={`border-b ${borderColor} py-2.5 px-2 text-right font-mono tabular-nums`}
                    >
                      {formatINR(calc?.taxableAmount ?? 0)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Row 6: Bottom Split — Words, Notes, Cheque (Left) | Summary & Signature (Right) */}
      <div className="grid grid-cols-2 divide-x divide-[#64748B] min-h-[290px]">
        {/* Left Column */}
        <div className="px-4 py-3.5 flex flex-col justify-start gap-6">
          <div>
            <div className="text-[11.5px] text-[#111827]">Total In Words</div>
            <p className="mt-1 text-[12px] font-bold text-[#000000] leading-snug">
              {calculations.amountInWords}
            </p>
          </div>

          <div>
            <div className="text-[11.5px] text-[#111827]">Notes</div>
            {trimmedNote ? (
              <p className="mt-0.5 text-[11.5px] text-[#111827] leading-snug whitespace-pre-line break-words">
                {trimmedNote}
              </p>
            ) : null}
            {showThanksLine ? (
              <p className="mt-0.5 text-[11.5px] text-[#111827] leading-snug">
                {trimmedThanks}
              </p>
            ) : null}
          </div>

          <div>
            <div className="text-[11.5px] text-[#111827]">
              Cheque / DD should be drawn in favour of
            </div>
            <div className="mt-0.5 text-[12px] font-bold text-[#000000] uppercase">
              {effectiveChequePayee}
            </div>
          </div>
        </div>

        {/* Right Column: Summary (top) + Authorized Signature (bottom) */}
        <div className="px-4 py-3.5 flex flex-col justify-between gap-10">
          {/* Summary rows (Sub Total, CGST, SGST, Rounding, Total, Balance Due) */}
          <div className="space-y-1.5 text-[12px] text-[#000000]">
            <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
              <span className="text-center">Sub Total</span>
              <span className="text-right font-mono tabular-nums">
                {formatINR(calculations.subtotal)}
              </span>
            </div>

            {singleSlab ? (
              <>
                <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
                  <span className="text-center">{cgstLabel}</span>
                  <span className="text-right font-mono tabular-nums">
                    {formatINR(calculations.totalCgst)}
                  </span>
                </div>
                <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
                  <span className="text-center">{sgstLabel}</span>
                  <span className="text-right font-mono tabular-nums">
                    {formatINR(calculations.totalSgst)}
                  </span>
                </div>
              </>
            ) : (
              <>
                {calculations.taxBreakup.map((slab) => (
                  <div
                    key={`cgst-${slab.cgstPercent}-${slab.sgstPercent}`}
                    className="grid grid-cols-[1fr_110px] items-baseline gap-2"
                  >
                    <span className="text-center">
                      CGST ({formatRate(slab.cgstPercent)})
                    </span>
                    <span className="text-right font-mono tabular-nums">
                      {formatINR(slab.cgstAmount)}
                    </span>
                  </div>
                ))}
                {calculations.taxBreakup.map((slab) => (
                  <div
                    key={`sgst-${slab.cgstPercent}-${slab.sgstPercent}`}
                    className="grid grid-cols-[1fr_110px] items-baseline gap-2"
                  >
                    <span className="text-center">
                      SGST ({formatRate(slab.sgstPercent)})
                    </span>
                    <span className="text-right font-mono tabular-nums">
                      {formatINR(slab.sgstAmount)}
                    </span>
                  </div>
                ))}
                {calculations.taxBreakup.length === 0 ? (
                  <>
                    <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
                      <span className="text-center">CGST</span>
                      <span className="text-right font-mono tabular-nums">
                        {formatINR(0)}
                      </span>
                    </div>
                    <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
                      <span className="text-center">SGST</span>
                      <span className="text-right font-mono tabular-nums">
                        {formatINR(0)}
                      </span>
                    </div>
                  </>
                ) : null}
              </>
            )}

            <div className="grid grid-cols-[1fr_110px] items-baseline gap-2">
              <span className="text-center">Rounding</span>
              <span className="text-right font-mono tabular-nums">
                {calculations.rounding < 0 ? '-' : ''}
                {formatINR(Math.abs(calculations.rounding))}
              </span>
            </div>

            <div className="grid grid-cols-[1fr_110px] items-baseline gap-2 font-bold">
              <span className="text-center">Total</span>
              <span
                data-testid="preview-grand-total"
                className="text-right font-mono tabular-nums"
              >
                ₹{formatINR(calculations.grandTotal)}
              </span>
            </div>

            <div className="grid grid-cols-[1fr_110px] items-baseline gap-2 font-bold">
              <span className="text-center">Balance Due</span>
              <span
                data-testid="preview-balance-due"
                className="text-right font-mono tabular-nums"
              >
                ₹{formatINR(balanceDue)}
              </span>
            </div>
          </div>

          {/* Signature Block */}
          <div className="pt-4">
            <div className="text-[12px] text-[#000000]">
              For {effectiveCompanyName.toUpperCase()}
            </div>

            <div className="mt-4 flex flex-col items-center justify-end min-h-[56px]">
              {invoice.signatureDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={invoice.signatureDataUrl}
                  alt="Authorized signature"
                  className="h-11 max-w-[160px] object-contain mb-1"
                />
              ) : (
                <div className="h-10" aria-hidden="true" />
              )}
              <div className="text-[12px] text-[#000000] text-center">
                Authorized Signature
              </div>
              {invoice.authorizedSignatory.trim() ? (
                <div className="text-[10.5px] text-[#334155] text-center">
                  {invoice.authorizedSignatory.trim()}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
