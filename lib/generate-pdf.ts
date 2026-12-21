import { jsPDF } from 'jspdf';
import type { InvoiceCalculations, InvoiceRecord } from './types';
import {
  formatINR,
  formatInvoiceDate,
  formatQty,
  formatRate,
  round2,
} from './invoice-math';

function pdfSafeText(input: string): string {
  // Built-in PDF Helvetica uses WinAnsiEncoding and lacks ₹ (U+20B9)
  return input
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

function getSafeImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' | null {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return null;
}

export function getInvoicePdfFilename(invoiceNumber: string): string {
  const safeInvNum = invoiceNumber.trim().replace(/[^a-zA-Z0-9-_]+/g, '-');
  return safeInvNum ? `Tax-Invoice-${safeInvNum}.pdf` : 'Tax-Invoice.pdf';
}

export function buildInvoicePdfDoc(
  invoice: InvoiceRecord,
  calculations: InvoiceCalculations
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 10;
  const left = margin;
  const right = pageWidth - margin;
  const width = right - left; // 190mm
  const midX = left + width / 2; // 105mm
  const maxContentY = pageHeight - margin;

  const lineGray = 90; // Crisp slate-grey matching box-grid reference
  const setGridStroke = () => {
    doc.setDrawColor(lineGray, lineGray, lineGray);
    doc.setLineWidth(0.28);
  };

  setGridStroke();
  doc.setTextColor(0, 0, 0);

  const companyName = pdfSafeText(invoice.company.name.trim() || 'YOUR COMPANY NAME');
  const companyAddress = pdfSafeText(invoice.company.address.trim() || 'Office Address');
  const companyGstin = pdfSafeText(invoice.company.gstin.trim().toUpperCase() || '-');
  const companyMobile = pdfSafeText(invoice.company.mobile.trim() || '-');
  const companyEmail = pdfSafeText(invoice.company.email?.trim() || '');
  const invNumber = pdfSafeText(invoice.invoiceNumber.trim() || '-');
  const invDate = pdfSafeText(formatInvoiceDate(invoice.invoiceDate));

  let y = margin;

  // ================= ROW 1: Company Info (Left) + TAX INVOICE (Right) =================
  const headerTopY = y;
  let textLeftX = left + 4;
  let logoDrawnHeight = 0;

  if (invoice.company.logoDataUrl) {
    const imgFmt = getSafeImageFormat(invoice.company.logoDataUrl);
    if (imgFmt) {
      try {
        doc.addImage(invoice.company.logoDataUrl, imgFmt, left + 4, headerTopY + 4, 14, 14);
        textLeftX = left + 21;
        logoDrawnHeight = 14;
      } catch {
        // Skip invalid image data gracefully
      }
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const maxCompanyWidth = 108 - (textLeftX - (left + 4));
  const companyLines = doc.splitTextToSize(companyName.toUpperCase(), maxCompanyWidth);
  doc.text(companyLines, textLeftX, headerTopY + 8.2);
  let hCursorY = headerTopY + 8.2 + companyLines.length * 5.2 - 0.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const addrLines = doc.splitTextToSize(companyAddress, maxCompanyWidth);
  doc.text(addrLines, textLeftX, hCursorY + 1);
  hCursorY += 1 + addrLines.length * 3.8;

  doc.text(`GSTIN ${companyGstin}`, textLeftX, hCursorY + 0.8);
  hCursorY += 4.8;

  const headerHeight = Math.max(24, hCursorY - headerTopY, logoDrawnHeight + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(22);
  doc.text('TAX INVOICE', right - 4, headerTopY + headerHeight / 2 + 2.8, {
    align: 'right',
  });

  doc.line(left, headerTopY + headerHeight, right, headerTopY + headerHeight);
  y = headerTopY + headerHeight;

  // ================= ROW 2: Invoice No & Date (Left) | Mob No & Email (Right) =================
  const metaTopY = y;
  const metaRowsLeft = 2;
  const metaRowsRight = companyEmail ? 2 : 1;
  const metaHeight = Math.max(metaRowsLeft, metaRowsRight) * 5.2 + 5;

  doc.setFontSize(8.7);
  // Left cell
  doc.setFont('helvetica', 'normal');
  doc.text('Invoice No.', left + 4, metaTopY + 5.6);
  doc.text('Invoice Date', left + 4, metaTopY + 10.8);
  doc.setFont('helvetica', 'bold');
  doc.text(':', left + 31, metaTopY + 5.6);
  doc.text(':', left + 31, metaTopY + 10.8);
  doc.text(invNumber, left + 34.5, metaTopY + 5.6);
  doc.text(invDate, left + 34.5, metaTopY + 10.8);

  // Right cell
  doc.setFont('helvetica', 'normal');
  doc.text('Mob No', midX + 4, metaTopY + 5.6);
  doc.setFont('helvetica', 'bold');
  doc.text(':', midX + 26, metaTopY + 5.6);
  doc.text(companyMobile, midX + 29.5, metaTopY + 5.6);

  if (companyEmail) {
    doc.setFont('helvetica', 'normal');
    doc.text('Email', midX + 4, metaTopY + 10.8);
    doc.setFont('helvetica', 'bold');
    doc.text(':', midX + 26, metaTopY + 10.8);
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(companyEmail, width / 2 - 33)[0] || '', midX + 29.5, metaTopY + 10.8);
  }

  doc.line(midX, metaTopY, midX, metaTopY + metaHeight);
  doc.line(left, metaTopY + metaHeight, right, metaTopY + metaHeight);
  y = metaTopY + metaHeight;

  // ================= ROW 3: Bill To / Ship To Header =================
  const billHeaderHeight = 7;
  const showShipTo = !invoice.shipToSameAsBillTo;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('Bill To', left + 4, y + 4.8);
  if (showShipTo) {
    doc.line(midX, y, midX, y + billHeaderHeight);
    doc.text('Ship To', midX + 4, y + 4.8);
  }
  doc.line(left, y + billHeaderHeight, right, y + billHeaderHeight);
  y += billHeaderHeight;

  // ================= ROW 4: Party Details Split Box =================
  const partyTopY = y;
  const partyColWidth = width / 2 - 8;

  const billName = pdfSafeText(invoice.billTo.name.trim() || 'RECIPIENT / PARTY NAME').toUpperCase();
  const billAddr = pdfSafeText(invoice.billTo.address.trim());
  const billGstin = pdfSafeText(invoice.billTo.gstin.trim().toUpperCase() || 'UNREGISTERED');
  const billMobile = pdfSafeText(invoice.billTo.mobile?.trim() || '');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  const billNameLines = doc.splitTextToSize(billName, partyColWidth);
  const billAddrLines = billAddr ? doc.splitTextToSize(billAddr.toUpperCase(), partyColWidth) : [];
  let leftBlockHeight =
    4.5 +
    billNameLines.length * 4.2 +
    billAddrLines.length * 4.0 +
    6 +
    (billMobile ? 4.2 : 0) +
    3.5;

  let shipNameLines: string[] = [];
  let shipAddrLines: string[] = [];
  let shipGstin = '';
  let shipMobile = '';
  let rightBlockHeight = 0;

  if (showShipTo) {
    const sName = pdfSafeText(
      invoice.shipTo.name.trim() || invoice.billTo.name.trim() || 'SHIPPING PARTY NAME'
    ).toUpperCase();
    const sAddr = pdfSafeText(invoice.shipTo.address.trim());
    shipGstin = pdfSafeText(invoice.shipTo.gstin.trim().toUpperCase() || '-');
    shipMobile = pdfSafeText(invoice.shipTo.mobile?.trim() || '');
    shipNameLines = doc.splitTextToSize(sName, partyColWidth);
    shipAddrLines = sAddr ? doc.splitTextToSize(sAddr.toUpperCase(), partyColWidth) : [];
    rightBlockHeight =
      4.5 +
      shipNameLines.length * 4.2 +
      shipAddrLines.length * 4.0 +
      6 +
      (shipMobile ? 4.2 : 0) +
      3.5;
  }

  const partyHeight = Math.max(28, leftBlockHeight, rightBlockHeight);

  // Draw Bill To
  let pCursor = partyTopY + 5.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text(billNameLines, left + 4, pCursor);
  pCursor += billNameLines.length * 4.2;
  if (billAddrLines.length > 0) {
    doc.text(billAddrLines, left + 4, pCursor);
  }

  const billBottomBase = partyTopY + partyHeight - (billMobile ? 7.2 : 3.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.7);
  doc.text(`GSTIN - ${billGstin}`, left + 4, billBottomBase);
  if (billMobile) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.text(`Mob: ${billMobile}`, left + 4, billBottomBase + 4.1);
  }

  // Draw Ship To (if enabled)
  if (showShipTo) {
    let sCursor = partyTopY + 5.6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.text(shipNameLines, midX + 4, sCursor);
    sCursor += shipNameLines.length * 4.2;
    if (shipAddrLines.length > 0) {
      doc.text(shipAddrLines, midX + 4, sCursor);
    }
    const shipBottomBase = partyTopY + partyHeight - (shipMobile ? 7.2 : 3.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.7);
    doc.text(`GSTIN - ${shipGstin}`, midX + 4, shipBottomBase);
    if (shipMobile) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.text(`Mob: ${shipMobile}`, midX + 4, shipBottomBase + 4.1);
    }
  }

  doc.line(midX, partyTopY, midX, partyTopY + partyHeight);
  doc.line(left, partyTopY + partyHeight, right, partyTopY + partyHeight);
  y = partyTopY + partyHeight;

  // ================= ROW 5: Items Table (Grouped CGST & SGST Headers) =================
  const cols = [9, 51, 18, 18, 19, 12, 16, 12, 16, 19]; // sums to 190mm
  const colX: number[] = [];
  let acc = left;
  for (const cw of cols) {
    colX.push(acc);
    acc += cw;
  }

  const drawTableHeader = (startY: number): number => {
    const hTop = 5.8;
    const hBot = 5.8;
    const hTotal = hTop + hBot;

    setGridStroke();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);

    // Outer bottom border of header
    doc.line(left, startY + hTotal, right, startY + hTotal);
    // Horizontal divider under CGST & SGST group headers
    doc.line(colX[5], startY + hTop, colX[9], startY + hTop);

    // Vertical lines spanning full header height
    [1, 2, 3, 4, 5, 7, 9].forEach((idx) => {
      doc.line(colX[idx], startY, colX[idx], startY + hTotal);
    });
    // Vertical lines for % | Amt subcolumns
    [6, 8].forEach((idx) => {
      doc.line(colX[idx], startY + hTop, colX[idx], startY + hTotal);
    });

    // Labels
    doc.text('#', colX[0] + cols[0] / 2, startY + hTotal / 2 + 1.1, { align: 'center' });
    doc.text('Item & Description', colX[1] + 2, startY + hTotal / 2 + 1.1);
    doc.text('HSN', colX[2] + cols[2] / 2, startY + 4.5, { align: 'center' });
    doc.text('/SAC', colX[2] + cols[2] / 2, startY + 8.6, { align: 'center' });
    doc.text('Qty', colX[3] + cols[3] / 2, startY + hTotal / 2 + 1.1, { align: 'center' });
    doc.text('Rate', colX[4] + cols[4] / 2, startY + hTotal / 2 + 1.1, { align: 'center' });
    doc.text('CGST', colX[5] + (cols[5] + cols[6]) / 2, startY + 4.2, { align: 'center' });
    doc.text('SGST', colX[7] + (cols[7] + cols[8]) / 2, startY + 4.2, { align: 'center' });
    doc.text('%', colX[5] + cols[5] / 2, startY + hTop + 4.1, { align: 'center' });
    doc.text('Amt', colX[6] + cols[6] / 2, startY + hTop + 4.1, { align: 'center' });
    doc.text('%', colX[7] + cols[7] / 2, startY + hTop + 4.1, { align: 'center' });
    doc.text('Amt', colX[8] + cols[8] / 2, startY + hTop + 4.1, { align: 'center' });
    doc.text('Amount', colX[9] + cols[9] / 2, startY + hTotal / 2 + 1.1, { align: 'center' });

    return startY + hTotal;
  };

  // Frame initial page top/sides
  doc.rect(left, margin, width, y - margin);
  y = drawTableHeader(y);

  const lineMap = new Map(calculations.lines.map((l) => [l.id, l]));
  let tablePageStartY = y - 11.6;

  invoice.items.forEach((item, idx) => {
    const calc = lineMap.get(item.id);
    const desc = pdfSafeText(item.description.trim() || `Item #${idx + 1}`);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const descLines = doc.splitTextToSize(desc, cols[1] - 4);
    const rowHeight = Math.max(8, descLines.length * 3.9 + 4);

    if (y + rowHeight > maxContentY - 12) {
      // Close outer box on current page and continue cleanly on next page
      doc.line(left, tablePageStartY, left, y);
      doc.line(right, tablePageStartY, right, y);
      doc.addPage();
      y = margin;
      tablePageStartY = y;
      doc.line(left, y, right, y);
      y = drawTableHeader(y);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const textY = y + 5.1;

    doc.text(String(idx + 1), colX[0] + cols[0] / 2, textY, { align: 'center' });
    doc.text(descLines, colX[1] + 2, textY);
    doc.text(pdfSafeText(item.hsnSac.trim()), colX[2] + cols[2] / 2, textY, {
      align: 'center',
    });
    const qtyLabel = pdfSafeText(`${formatQty(item.quantity)}${item.unit.trim() ? ` ${item.unit.trim()}` : ''}`);
    doc.text(qtyLabel, colX[3] + 1.8, textY);
    doc.text(formatINR(item.rate), colX[4] + cols[4] - 1.8, textY, { align: 'right' });
    doc.text(formatRate(calc?.cgstPercent ?? item.cgstPercent), colX[5] + cols[5] - 1.5, textY, {
      align: 'right',
    });
    doc.text(formatINR(calc?.cgstAmount ?? 0), colX[6] + cols[6] - 1.5, textY, {
      align: 'right',
    });
    doc.text(formatRate(calc?.sgstPercent ?? item.sgstPercent), colX[7] + cols[7] - 1.5, textY, {
      align: 'right',
    });
    doc.text(formatINR(calc?.sgstAmount ?? 0), colX[8] + cols[8] - 1.5, textY, {
      align: 'right',
    });
    doc.text(formatINR(calc?.taxableAmount ?? 0), colX[9] + cols[9] - 1.8, textY, {
      align: 'right',
    });

    // Draw row borders
    for (let c = 1; c < cols.length; c++) {
      doc.line(colX[c], y, colX[c], y + rowHeight);
    }
    doc.line(left, y + rowHeight, right, y + rowHeight);
    y += rowHeight;
  });

  // Ensure left/right outer borders cover the table section
  doc.line(left, tablePageStartY, left, y);
  doc.line(right, tablePageStartY, right, y);

  // ================= ROW 6: Bottom Summary, Words, Notes, Cheque & Signature =================
  const singleSlab = calculations.taxBreakup.length === 1 ? calculations.taxBreakup[0] : null;
  const summaryRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'Sub Total', value: formatINR(calculations.subtotal) },
  ];

  if (singleSlab) {
    summaryRows.push({
      label: `CGST (${formatRate(singleSlab.cgstPercent)})`,
      value: formatINR(calculations.totalCgst),
    });
    summaryRows.push({
      label: `SGST (${formatRate(singleSlab.sgstPercent)})`,
      value: formatINR(calculations.totalSgst),
    });
  } else if (calculations.taxBreakup.length > 1) {
    calculations.taxBreakup.forEach((slab) => {
      summaryRows.push({
        label: `CGST (${formatRate(slab.cgstPercent)})`,
        value: formatINR(slab.cgstAmount),
      });
    });
    calculations.taxBreakup.forEach((slab) => {
      summaryRows.push({
        label: `SGST (${formatRate(slab.sgstPercent)})`,
        value: formatINR(slab.sgstAmount),
      });
    });
  } else {
    summaryRows.push({ label: 'CGST', value: formatINR(0) });
    summaryRows.push({ label: 'SGST', value: formatINR(0) });
  }

  const paidAmount = Math.max(0, Number(invoice.amountPaid) || 0);
  const balanceDue = round2(Math.max(0, calculations.grandTotal - paidAmount));

  summaryRows.push({
    label: 'Rounding',
    value: `${calculations.rounding < 0 ? '-' : ''}${formatINR(Math.abs(calculations.rounding))}`,
  });
  summaryRows.push({
    label: 'Total',
    value: `Rs. ${formatINR(calculations.grandTotal)}`,
    bold: true,
  });
  summaryRows.push({
    label: 'Balance Due',
    value: `Rs. ${formatINR(balanceDue)}`,
    bold: true,
  });

  const amountWordsText = pdfSafeText(calculations.amountInWords);
  const trimmedNote = pdfSafeText(invoice.note.trim());
  const trimmedThanks = pdfSafeText(invoice.thanksMessage.trim());
  const showThanks =
    trimmedThanks.length > 0 &&
    !trimmedNote.toLowerCase().includes(trimmedThanks.toLowerCase().replace(/\.$/, ''));
  const chequePayee = pdfSafeText(invoice.chequePayee.trim() || companyName).toUpperCase();

  doc.setFontSize(8.8);
  const wordLines = doc.splitTextToSize(amountWordsText, width / 2 - 8);
  const noteLines = trimmedNote ? doc.splitTextToSize(trimmedNote, width / 2 - 8) : [];
  const leftFooterNeeded =
    12 + wordLines.length * 4.2 + 8 + noteLines.length * 4.0 + (showThanks ? 4.5 : 0) + 18;
  const rightFooterNeeded = 6 + summaryRows.length * 5.2 + 34;
  const footerHeight = Math.max(82, leftFooterNeeded, rightFooterNeeded);

  if (y + footerHeight > maxContentY) {
    doc.addPage();
    y = margin;
    doc.line(left, y, right, y);
  }

  const footerTopY = y;
  const footerBottomY = footerTopY + footerHeight;

  // Left column content
  let lfY = footerTopY + 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.text('Total In Words', left + 4, lfY);
  lfY += 4.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(wordLines, left + 4, lfY);
  lfY += wordLines.length * 4.2 + 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.text('Notes', left + 4, lfY);
  lfY += 4.4;
  if (noteLines.length > 0) {
    doc.text(noteLines, left + 4, lfY);
    lfY += noteLines.length * 4.0;
  }
  if (showThanks) {
    doc.text(trimmedThanks, left + 4, lfY);
    lfY += 4.4;
  }

  lfY += 4.5;
  doc.text('Cheque / DD should be drawn in favour of', left + 4, lfY);
  lfY += 4.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(doc.splitTextToSize(chequePayee, width / 2 - 8), left + 4, lfY);

  // Right column: summary rows
  let rfY = footerTopY + 6.8;
  const summaryLabelCenterX = midX + 35;
  const summaryValRightX = right - 4;
  summaryRows.forEach((row) => {
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(8.8);
    doc.text(row.label, summaryLabelCenterX, rfY, { align: 'center' });
    doc.text(row.value, summaryValRightX, rfY, { align: 'right' });
    rfY += 5.2;
  });

  // Right column: signature block
  const sigTopY = Math.max(rfY + 12, footerBottomY - 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.text(`For ${companyName.toUpperCase()}`, midX + 4, sigTopY);

  if (invoice.signatureDataUrl) {
    const sigFmt = getSafeImageFormat(invoice.signatureDataUrl);
    if (sigFmt) {
      try {
        doc.addImage(
          invoice.signatureDataUrl,
          sigFmt,
          midX + width / 4 - 18,
          footerBottomY - 22,
          36,
          12
        );
      } catch {
        // Ignore unsupported image payload
      }
    }
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  const sigLabelY = invoice.authorizedSignatory.trim() ? footerBottomY - 6.8 : footerBottomY - 4.2;
  doc.text('Authorized Signature', midX + width / 4, sigLabelY, { align: 'center' });
  if (invoice.authorizedSignatory.trim()) {
    doc.setFontSize(7.8);
    doc.text(
      pdfSafeText(invoice.authorizedSignatory.trim()),
      midX + width / 4,
      footerBottomY - 3.2,
      { align: 'center' }
    );
  }

  // Outer borders + center divider for footer section
  doc.rect(left, footerTopY, width, footerHeight);
  doc.line(midX, footerTopY, midX, footerBottomY);

  return doc;
}

export function downloadInvoicePdf(
  invoice: InvoiceRecord,
  calculations: InvoiceCalculations
): string {
  const doc = buildInvoicePdfDoc(invoice, calculations);
  const filename = getInvoicePdfFilename(invoice.invoiceNumber);

  // Use explicit Blob + anchor download for reliable behavior inside iframes
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);

  return filename;
}
