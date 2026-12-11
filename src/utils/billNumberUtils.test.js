import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeBillNo,
  findDuplicateBill,
  computeNextAvailableBillNo,
  parseBillDateToIso,
  formatIsoToDDMMYY,
  shiftIsoDate,
  getMonthRangeForIso,
  getDateStringsInRange,
  filterBillsByDateRange,
} from './billNumberUtils.js';

test('normalizeBillNo trims whitespace and lowercases', () => {
  assert.equal(normalizeBillNo('  15573  '), '15573');
  assert.equal(normalizeBillNo(' AB-102 '), 'ab-102');
  assert.equal(normalizeBillNo(null), '');
});

test('findDuplicateBill checks globally with trimming/case-insensitivity and excludes own id', () => {
  const bills = [
    { id: 'uuid-1', bill_no: '15573', date: '10/12/26', cashier: 'shubham' },
    { id: 'uuid-2', billNo: 'INV-42', date: '11/12/26', cashier: 'admin' },
  ];

  const dup1 = findDuplicateBill(bills, ' 15573 ');
  assert.equal(dup1?.id, 'uuid-1');

  const dup2 = findDuplicateBill(bills, 'inv-42');
  assert.equal(dup2?.id, 'uuid-2');

  // Updating existing bill under its own id should NOT count as a duplicate
  assert.equal(findDuplicateBill(bills, '15573', 'uuid-1'), null);

  // Changing an existing bill's number to another bill's number IS a duplicate
  const crossDup = findDuplicateBill(bills, '15573', 'uuid-2');
  assert.equal(crossDup?.id, 'uuid-1');
});

test('computeNextAvailableBillNo picks max + 1 and skips occupied numbers', () => {
  assert.equal(computeNextAvailableBillNo([]), '14385');
  assert.equal(computeNextAvailableBillNo(['14384', '14385', 'INV-999']), '14386');
  assert.equal(computeNextAvailableBillNo(['15573', '15570', '15574']), '15575');
});

test('date parsing, shifting, month range, and range string generation handle rollovers', () => {
  assert.equal(parseBillDateToIso('11/12/26'), '2026-12-11');
  assert.equal(parseBillDateToIso('5/1/2026'), '2026-01-05');
  assert.equal(formatIsoToDDMMYY('2026-12-01'), '01/12/26');

  // Cross-month & cross-year shifting
  assert.equal(shiftIsoDate('2026-11-29', 3), '2026-12-02');
  assert.equal(shiftIsoDate('2026-01-02', -3), '2025-12-30');

  assert.deepEqual(getMonthRangeForIso('2026-02-15'), {
    fromIso: '2026-02-01',
    toIso: '2026-02-28',
  });

  const rangeStrings = getDateStringsInRange('2026-11-29', '2026-12-01');
  assert.ok(rangeStrings.includes('29/11/26'));
  assert.ok(rangeStrings.includes('30/11/26'));
  assert.ok(rangeStrings.includes('01/12/26'));

  // Ranges > maxDays return null to signal broad scan fallback
  assert.equal(getDateStringsInRange('2026-01-01', '2026-04-01', 45), null);
});

test('filterBillsByDateRange filters accurately across months and sorts newest date then highest bill #', () => {
  const bills = [
    { id: '1', bill_no: '100', date: '28/11/26', cashier: 'admin' },
    { id: '2', bill_no: '101', date: '30/11/26', cashier: 'shubham' },
    { id: '3', bill_no: '102', date: '02/12/26', cashier: 'deepak' },
    { id: '4', bill_no: '105', date: '02/12/26', cashier: 'shubham' },
    { id: '5', bill_no: '106', date: '10/12/26', cashier: 'admin' },
  ];

  const result = filterBillsByDateRange(bills, '2026-11-29', '2026-12-05');
  assert.deepEqual(
    result.map((b) => b.bill_no),
    ['105', '102', '101']
  );
});
