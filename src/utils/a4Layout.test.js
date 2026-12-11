import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_CONFIG,
  estimateReceiptHeightMm,
  normalizeBillForReceipt,
  packBillsIntoA4Pages,
} from './a4Layout.js';

function makeBill(id, itemCount = 3) {
  return {
    id: `uuid-${id}`,
    bill_no: String(14000 + id),
    date: '11/12/26',
    time: '12:30',
    customer_name: `Guest ${id}`,
    order_type: 'Dine In',
    table_no: String((id % 8) + 1),
    payment_mode: 'Cash',
    cashier: 'shubham',
    items: Array.from({ length: itemCount }, (_, idx) => ({
      id: `item-${id}-${idx}`,
      name: idx % 2 === 0 ? 'Ghar Ka Swaad Thali' : 'Masala Chai',
      quantity: 1,
      price: 100,
      note: idx === 0 ? '@special' : '',
    })),
    total_qty: itemCount,
    subtotal: itemCount * 100,
    grand_total: itemCount * 100,
  };
}

test('normalizeBillForReceipt supports both snake_case cloud rows and camelCase POS bills', () => {
  const cloudNormalized = normalizeBillForReceipt({
    id: '1',
    bill_no: '12276',
    date: '13/10/26',
    time: '19:55',
    customer_name: 'Aarav',
    order_type: 'Takeaway',
    table_no: '',
    payment_mode: 'UPI',
    total_qty: 4,
    subtotal: 255,
    grand_total: 255,
    items: [{ name: 'Veg Grilled Sandwich', quantity: 1, price: 90 }],
  });

  assert.equal(cloudNormalized.billNo, '12276');
  assert.equal(cloudNormalized.customerName, 'Aarav');
  assert.equal(cloudNormalized.orderType, 'Takeaway');
  assert.equal(cloudNormalized.paymentMode, 'UPI');
  assert.equal(cloudNormalized.totalQty, 4);
  assert.equal(cloudNormalized.grandTotal, 255);

  const posNormalized = normalizeBillForReceipt({
    billNo: '14384',
    customerName: 'Meera',
    orderType: 'Dine In',
    tableNo: '6',
    paymentMode: 'Card',
    totalQty: 2,
    subtotal: 200,
    grandTotal: 200,
    items: [],
  });

  assert.equal(posNormalized.billNo, '14384');
  assert.equal(posNormalized.customerName, 'Meera');
  assert.equal(posNormalized.tableNo, '6');
  assert.equal(posNormalized.grandTotal, 200);
});

test('estimateReceiptHeightMm scales up with item count, wrapped item names, and notes', () => {
  const shortBill = makeBill(1, 1);
  const tallBill = makeBill(2, 8);
  const wrappedBill = {
    items: [
      { name: 'Super Deluxe Malabar Paneer Feast Platter With Extra Butter', quantity: 1, price: 250, note: '@extra spicy' },
    ],
  };

  const shortHeight = estimateReceiptHeightMm(shortBill);
  const tallHeight = estimateReceiptHeightMm(tallBill);
  const wrappedHeight = estimateReceiptHeightMm(wrappedBill);

  assert.ok(shortHeight > 60);
  assert.ok(tallHeight > shortHeight + 25);
  assert.ok(wrappedHeight > shortHeight);
});

test('packBillsIntoA4Pages places 2 bills across columns 0 and 1 on Page 1', () => {
  const bills = [makeBill(1, 2), makeBill(2, 2)];
  const pages = packBillsIntoA4Pages(bills);

  assert.equal(pages.length, 1);
  assert.equal(pages[0].billCount, 2);
  assert.equal(pages[0].columns.length, 2);
  assert.equal(pages[0].columns[0].length, 1);
  assert.equal(pages[0].columns[1].length, 1);
});

test('packBillsIntoA4Pages packs 22 mixed-height bills across multiple pages without exceeding usableHeightMm or dropping bills', () => {
  const bills = Array.from({ length: 22 }, (_, i) => makeBill(i + 1, (i % 6) + 1));
  const pages = packBillsIntoA4Pages(bills);

  assert.ok(pages.length >= 3);
  const totalPacked = pages.reduce((sum, p) => sum + p.billCount, 0);
  assert.equal(totalPacked, 22);

  for (const page of pages) {
    assert.equal(page.columns.length, 2);
    for (const colHeight of page.colHeightsMm) {
      assert.ok(
        colHeight <= A4_CONFIG.usableHeightMm,
        `Column height ${colHeight}mm exceeded usableHeightMm ${A4_CONFIG.usableHeightMm}mm`
      );
    }
  }
});

test('packBillsIntoA4Pages handles an oversized single bill (> usableHeightMm) safely without dropping or looping', () => {
  const bills = [
    { ...makeBill(1, 2), _a4Key: 'normal-1' },
    { ...makeBill(2, 60), _a4Key: 'oversized-1' },
    { ...makeBill(3, 2), _a4Key: 'normal-2' },
  ];
  const pages = packBillsIntoA4Pages(bills, {
    'normal-1': 80,
    'oversized-1': 350,
    'normal-2': 80,
  });

  const totalPacked = pages.reduce((sum, p) => sum + p.billCount, 0);
  assert.equal(totalPacked, 3);
  assert.equal(pages.length, 1);
  assert.equal(pages[0].columns[1][0].key, 'oversized-1');
});
