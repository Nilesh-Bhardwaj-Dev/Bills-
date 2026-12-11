import React from 'react';
import Receipt from './Receipt';
import A4SheetLayout from './A4SheetLayout';
import { normalizeBillForReceipt } from '../utils/a4Layout';

export default function BatchReceiptPrint({ bills, paperWidth = '80mm' }) {
  if (!bills || bills.length === 0) return null;

  if (paperWidth === 'a4') {
    return <A4SheetLayout bills={bills} mode="print" />;
  }

  return (
    <div className="batch-print-container print-only">
      {bills.map((bill, index) => {
        const formattedBill = normalizeBillForReceipt(bill);

        return (
          <div
            key={bill.id || `batch-${index}`}
            className="batch-receipt-wrapper"
            style={{
              pageBreakAfter: index < bills.length - 1 ? 'always' : 'auto',
              breakAfter: index < bills.length - 1 ? 'page' : 'auto',
              paddingBottom: '8mm',
            }}
          >
            <Receipt
              billData={formattedBill}
              paperWidth={paperWidth}
              isPrintOnly={true}
            />
          </div>
        );
      })}
    </div>
  );
}
