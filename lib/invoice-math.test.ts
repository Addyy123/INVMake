import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLineItem,
  calculateInvoiceTotals,
  numberToIndianWords,
  formatINR,
  formatInvoiceDate,
  isValidGSTIN,
  getNextInvoiceNumber,
  validateInvoice,
} from './invoice-math';
import type { InvoiceItem, InvoiceRecord } from './types';

test('calculateLineItem splits CGST and SGST accurately', () => {
  const item: InvoiceItem = {
    id: '1',
    description: 'Steel Pipes',
    hsnSac: '7304',
    quantity: 10,
    unit: 'Pcs',
    rate: 1250,
    cgstPercent: 9,
    sgstPercent: 9,
  };
  const calc = calculateLineItem(item);
  assert.equal(calc.taxableAmount, 12500);
  assert.equal(calc.cgstAmount, 1125);
  assert.equal(calc.sgstAmount, 1125);
  assert.equal(calc.totalTax, 2250);
  assert.equal(calc.totalAmount, 14750);
});

test('calculateInvoiceTotals handles positive and negative rounding', () => {
  const itemsRoundUp: InvoiceItem[] = [
    {
      id: '1',
      description: 'Consulting',
      hsnSac: '9983',
      quantity: 1,
      unit: 'Nos',
      rate: 100.5,
      cgstPercent: 9,
      sgstPercent: 9,
    },
  ];
  // 100.50 + 9.05 + 9.05 = 118.60 -> rounds to 119 (+0.40)
  const up = calculateInvoiceTotals(itemsRoundUp, true);
  assert.equal(up.subtotal, 100.5);
  assert.equal(up.totalCgst, 9.05);
  assert.equal(up.totalSgst, 9.05);
  assert.equal(up.rawTotal, 118.6);
  assert.equal(up.rounding, 0.4);
  assert.equal(up.grandTotal, 119);

  const withoutRounding = calculateInvoiceTotals(itemsRoundUp, false);
  assert.equal(withoutRounding.rounding, 0);
  assert.equal(withoutRounding.grandTotal, 118.6);

  const itemsRoundDown: InvoiceItem[] = [
    {
      id: '2',
      description: 'Hardware',
      hsnSac: '8471',
      quantity: 1,
      unit: 'Nos',
      rate: 100.2,
      cgstPercent: 9,
      sgstPercent: 9,
    },
  ];
  // 100.20 + 9.02 + 9.02 = 118.24 -> rounds to 118 (-0.24)
  const down = calculateInvoiceTotals(itemsRoundDown, true);
  assert.equal(down.rawTotal, 118.24);
  assert.equal(down.rounding, -0.24);
  assert.equal(down.grandTotal, 118);
});

test('calculateInvoiceTotals builds sorted multi-rate GST slab breakup', () => {
  const items: InvoiceItem[] = [
    {
      id: 'a',
      description: 'Item 18%',
      hsnSac: '8501',
      quantity: 1,
      unit: 'Nos',
      rate: 1000,
      cgstPercent: 9,
      sgstPercent: 9,
    },
    {
      id: 'b',
      description: 'Item 5%',
      hsnSac: '4901',
      quantity: 2,
      unit: 'Nos',
      rate: 500,
      cgstPercent: 2.5,
      sgstPercent: 2.5,
    },
    {
      id: 'c',
      description: 'Another 18%',
      hsnSac: '8504',
      quantity: 1,
      unit: 'Nos',
      rate: 500,
      cgstPercent: 9,
      sgstPercent: 9,
    },
  ];

  const totals = calculateInvoiceTotals(items, false);
  assert.equal(totals.taxBreakup.length, 2);
  assert.equal(totals.taxBreakup[0].cgstPercent, 2.5);
  assert.equal(totals.taxBreakup[0].taxableAmount, 1000);
  assert.equal(totals.taxBreakup[0].cgstAmount, 25);
  assert.equal(totals.taxBreakup[1].cgstPercent, 9);
  assert.equal(totals.taxBreakup[1].taxableAmount, 1500);
  assert.equal(totals.taxBreakup[1].cgstAmount, 135);
});

test('numberToIndianWords converts Indian numbering system accurately', () => {
  assert.equal(numberToIndianWords(0), 'Indian Rupee – Zero Only');
  assert.equal(
    numberToIndianWords(1339),
    'Indian Rupee – One Thousand Three Hundred Thirty-Nine Only'
  );
  assert.equal(
    numberToIndianWords(14750),
    'Indian Rupee – Fourteen Thousand Seven Hundred Fifty Only'
  );
  assert.equal(
    numberToIndianWords(125400),
    'Indian Rupee – One Lakh Twenty-Five Thousand Four Hundred Only'
  );
  assert.equal(
    numberToIndianWords(20503040.75),
    'Indian Rupee – Two Crore Five Lakh Three Thousand Forty and Seventy-Five Paise Only'
  );
  assert.equal(
    numberToIndianWords(10000000),
    'Indian Rupee – One Crore Only'
  );
});

test('reference format math: 5 x 255 with 2.5% CGST + 2.5% SGST rounds to 1339', () => {
  const refItems: InvoiceItem[] = [
    {
      id: 'ref-1',
      description: 'Latex Powder Free Hand Gloves',
      hsnSac: '',
      quantity: 5,
      unit: 'Box',
      rate: 255,
      cgstPercent: 2.5,
      sgstPercent: 2.5,
    },
  ];
  const calc = calculateInvoiceTotals(refItems, true);
  assert.equal(calc.lines[0].taxableAmount, 1275);
  assert.equal(calc.lines[0].cgstAmount, 31.88);
  assert.equal(calc.lines[0].sgstAmount, 31.88);
  assert.equal(calc.subtotal, 1275);
  assert.equal(calc.totalCgst, 31.88);
  assert.equal(calc.totalSgst, 31.88);
  assert.equal(calc.rounding, 0.24);
  assert.equal(calc.grandTotal, 1339);
  assert.equal(
    calc.amountInWords,
    'Indian Rupee – One Thousand Three Hundred Thirty-Nine Only'
  );
});

test('formatINR and formatInvoiceDate match Indian formats', () => {
  assert.equal(formatINR(125400.5), '1,25,400.50');
  assert.equal(formatInvoiceDate('2026-12-21'), '21/12/2026');
});

test('isValidGSTIN validates 15-character Indian GSTIN format', () => {
  assert.equal(isValidGSTIN('27AABCS1429B1Z5'), true);
  assert.equal(isValidGSTIN('27aabcs1429b1z5'), true);
  assert.equal(isValidGSTIN('27AABCS1429B1'), false);
  assert.equal(isValidGSTIN('INVALIDGSTIN123'), false);
});

test('getNextInvoiceNumber increments matching prefix sequences', () => {
  assert.equal(
    getNextInvoiceNumber('INV/2026-27/', ['INV/2026-27/001', 'INV/2026-27/004']),
    'INV/2026-27/005'
  );
  assert.equal(getNextInvoiceNumber('LB/26-27/', []), 'LB/26-27/001');
});

test('validateInvoice catches missing required fields and malformed GSTIN', () => {
  const invalid: InvoiceRecord = {
    id: 'test-1',
    invoiceNumber: '',
    invoiceDate: '2026-12-20',
    company: {
      name: '',
      address: '',
      gstin: 'BADGST',
      mobile: '',
    },
    billTo: {
      name: '',
      address: '',
      gstin: '',
    },
    shipToSameAsBillTo: true,
    shipTo: {
      name: '',
      address: '',
      gstin: '',
    },
    items: [],
    enableRounding: true,
    note: '',
    thanksMessage: 'Thanks for your business',
    chequePayee: '',
    authorizedSignatory: '',
    createdAt: '',
    updatedAt: '',
  };

  const issues = validateInvoice(invalid);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  assert.equal(errors.length, 4); // company name, invoice number, bill to name, items
  assert.equal(warnings.length, 1); // bad GSTIN
});
