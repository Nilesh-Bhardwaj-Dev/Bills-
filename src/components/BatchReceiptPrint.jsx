import React from 'react';
import Receipt from './Receipt';

export default function BatchReceiptPrint({ bills, paperWidth = '80mm' }) {
  if (!bills || bills.length === 0) return null;

  return (
    <div className="batch-print-container print-only">
      {bills.map((bill, index) => {
        // Normalize bill format for Receipt component
        const formattedBill = {
          shopName: bill.shopName || 'Pretty Bakes & Cafe',
          billNo: bill.bill_no || bill.billNo,
          date: bill.date,
          time: bill.time,
          customerName: bill.customer_name || bill.customerName,
          cashier: bill.cashier || 'biller',
          orderType: bill.order_type || bill.orderType || 'Dine In',
          tableNo: bill.table_no || bill.tableNo || '1',
          paymentMode: bill.payment_mode || bill.paymentMode || 'Cash',
          items: bill.items || [],
          totalQty: bill.total_qty || bill.totalQty,
          subtotal: bill.subtotal,
          grandTotal: bill.grand_total || bill.grandTotal,
        };

        return (
          <div
            key={bill.id || `batch-${index}`}
            className="batch-receipt-wrapper"
            style={{
              pageBreakAfter: 'always',
              breakAfter: 'page',
              marginBottom: '20px',
            }}
          >
            <Receipt
              billData={formattedBill}
              paperWidth={paperWidth}
              isPrintOnly={true}
            />

            {/* Visual perforation divider for thermal roll cutting */}
            {index < bills.length - 1 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '12px 0',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  color: '#666',
                  borderTop: '1px dashed #444',
                  borderBottom: '1px dashed #444',
                  margin: '10px 0',
                }}
              >
                ✂ - - - - CUT HERE (NEXT BILL #{bills[index + 1].bill_no || bills[index + 1].billNo}) - - - - ✂
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
