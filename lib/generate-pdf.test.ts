import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoicePdfDoc, getInvoicePdfFilename } from './generate-pdf';
import { calculateInvoiceTotals } from './invoice-math';
import { createSampleInvoice } from './storage';

test('getInvoicePdfFilename sanitizes invoice number cleanly', () => {
  assert.equal(
    getInvoicePdfFilename('INV/2026-27/001'),
    'Tax-Invoice-INV-2026-27-001.pdf'
  );
  assert.equal(getInvoicePdfFilename('   '), 'Tax-Invoice.pdf');
});

test('buildInvoicePdfDoc generates valid non-empty A4 PDF binary', () => {
  const sample = createSampleInvoice();
  const calcs = calculateInvoiceTotals(sample.items, sample.enableRounding);
  const doc = buildInvoicePdfDoc(sample, calcs);
  const pdfString = doc.output('datauristring');
  assert.ok(pdfString.startsWith('data:application/pdf'));
  const raw = doc.output();
  assert.ok(raw.startsWith('%PDF-'));
  assert.ok(raw.length > 2000, `Expected substantial PDF content, got ${raw.length} bytes`);
});

test('buildInvoicePdfDoc supports multi-page long item lists cleanly', () => {
  const sample = createSampleInvoice();
  sample.items = Array.from({ length: 42 }, (_, idx) => ({
    id: `it_${idx}`,
    description: `Industrial Fastener Set Grade ${idx + 1} with Galvanized Washers`,
    hsnSac: '7318',
    quantity: idx + 1,
    unit: 'Box',
    rate: 150,
    cgstPercent: idx % 2 === 0 ? 9 : 2.5,
    sgstPercent: idx % 2 === 0 ? 9 : 2.5,
  }));
  const calcs = calculateInvoiceTotals(sample.items, sample.enableRounding);
  const doc = buildInvoicePdfDoc(sample, calcs);
  assert.ok(doc.getNumberOfPages() >= 2, 'Expected 42 items to paginate onto 2+ pages');
});
