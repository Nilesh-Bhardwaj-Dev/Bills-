import { DEFAULT_CASHIER, SHOP_NAME } from './constants.js';

export const PAPER_MODES = {
  THERMAL_80: '80mm',
  THERMAL_58: '58mm',
  A4: 'a4',
};

export const VALID_PAPER_MODES = [
  PAPER_MODES.THERMAL_80,
  PAPER_MODES.THERMAL_58,
  PAPER_MODES.A4,
];

export const PAPER_WIDTH_STORAGE_KEY = 'pretty_bakes_paper_width';

export const A4_CONFIG = {
  pageWidthMm: 210,
  pageHeightMm: 297,
  renderHeightMm: 296,
  pageMarginYmm: 8,
  pageMarginXmm: 15,
  columns: 2,
  billWidthMm: 80,
  colGapMm: 20,
  rowGapMm: 5,
  usableHeightMm: 280,
  cellPaddingYmm: 3.5,
  cellPaddingXmm: 7.5,
};

/**
 * Normalize Supabase snake_case rows or POS camelCase bill objects
 * into the shape expected by Receipt.
 */
export function normalizeBillForReceipt(bill = {}) {
  return {
    id: bill.id,
    shopName: bill.shopName || SHOP_NAME,
    billNo: bill.bill_no || bill.billNo || '',
    date: bill.date || '',
    time: bill.time || '',
    customerName: bill.customer_name ?? bill.customerName ?? '',
    cashier: bill.cashier || DEFAULT_CASHIER,
    orderType: bill.order_type || bill.orderType || 'Dine In',
    tableNo: bill.table_no ?? bill.tableNo ?? '1',
    paymentMode: bill.payment_mode || bill.paymentMode || 'Cash',
    items: Array.isArray(bill.items) ? bill.items : [],
    totalQty: bill.total_qty ?? bill.totalQty ?? 0,
    subtotal: bill.subtotal ?? 0,
    grandTotal: bill.grand_total ?? bill.grandTotal ?? 0,
  };
}

/**
 * Deterministic height estimator (in mm) for an 80mm receipt cell
 * before or without DOM measurement.
 */
export function estimateReceiptHeightMm(bill = {}) {
  const items = Array.isArray(bill.items) ? bill.items : [];
  let heightMm = 68;

  if (items.length === 0) {
    heightMm += 8;
  } else {
    for (const item of items) {
      const nameLength = String(item?.name || '').trim().length || 1;
      const nameLines = Math.max(1, Math.ceil(nameLength / 14));
      const noteHeight = item?.note ? 3.8 : 0;
      heightMm += nameLines * 4.2 + noteHeight + 1.4;
    }
  }

  return heightMm + 4;
}

/**
 * Get stable key for a bill entry inside A4 packing.
 */
export function getA4BillKey(bill, index) {
  if (bill && bill._a4Key) {
    return String(bill._a4Key);
  }
  const base = bill?.id || bill?.bill_no || bill?.billNo || 'bill';
  return `${base}-${index}`;
}

function createEmptyPage(pageNumber, columnCount) {
  return {
    pageNumber,
    columns: Array.from({ length: columnCount }, () => []),
    colHeightsMm: Array.from({ length: columnCount }, () => 0),
    billCount: 0,
  };
}

/**
 * Pack bills into A4 portrait pages using shortest-column-first
 * 2-strip packing so mixed-height 80mm receipts waste minimal paper.
 */
export function packBillsIntoA4Pages(bills = [], measuredHeightsMm = {}, config = A4_CONFIG) {
  if (!Array.isArray(bills) || bills.length === 0) {
    return [];
  }

  const columnCount = config.columns || 2;
  const rowGapMm = config.rowGapMm ?? 5;
  const usableHeightMm = config.usableHeightMm ?? 280;

  const pages = [];
  let currentPage = createEmptyPage(1, columnCount);

  bills.forEach((rawBill, index) => {
    const key = getA4BillKey(rawBill, index);
    const normalizedBill = normalizeBillForReceipt(rawBill);
    const measured = measuredHeightsMm[key];
    const heightMm =
      typeof measured === 'number' && Number.isFinite(measured) && measured > 0
        ? measured
        : estimateReceiptHeightMm(normalizedBill);

    const entry = {
      key,
      bill: normalizedBill,
      heightMm,
    };

    // Pick shortest column on current page that can fit this bill
    let bestCol = -1;
    let bestHeight = Infinity;

    for (let c = 0; c < columnCount; c += 1) {
      const colHasItems = currentPage.columns[c].length > 0;
      const nextHeight = currentPage.colHeightsMm[c] + (colHasItems ? rowGapMm : 0) + heightMm;
      if (nextHeight <= usableHeightMm && currentPage.colHeightsMm[c] < bestHeight) {
        bestHeight = currentPage.colHeightsMm[c];
        bestCol = c;
      }
    }

    if (bestCol !== -1) {
      const colHasItems = currentPage.columns[bestCol].length > 0;
      currentPage.columns[bestCol].push(entry);
      currentPage.colHeightsMm[bestCol] += (colHasItems ? rowGapMm : 0) + heightMm;
      currentPage.billCount += 1;
      return;
    }

    // Handle oversized single bill (> usableHeightMm) by placing in first empty column
    if (heightMm > usableHeightMm) {
      let emptyCol = currentPage.columns.findIndex((col) => col.length === 0);
      if (emptyCol === -1) {
        pages.push(currentPage);
        currentPage = createEmptyPage(pages.length + 1, columnCount);
        emptyCol = 0;
      }
      currentPage.columns[emptyCol].push(entry);
      currentPage.colHeightsMm[emptyCol] = heightMm;
      currentPage.billCount += 1;
      return;
    }

    // Normal overflow: finalize current page and start a new page in column 0
    if (currentPage.billCount > 0) {
      pages.push(currentPage);
      currentPage = createEmptyPage(pages.length + 1, columnCount);
    }

    currentPage.columns[0].push(entry);
    currentPage.colHeightsMm[0] = heightMm;
    currentPage.billCount += 1;
  });

  if (currentPage.billCount > 0) {
    pages.push(currentPage);
  }

  return pages;
}
