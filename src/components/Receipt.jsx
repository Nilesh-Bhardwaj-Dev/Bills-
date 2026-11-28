import React from 'react';
import { SHOP_NAME } from '../utils/constants';

/**
 * Receipt component matching Pretty Bakes & Cafe thermal receipt exactly:
 * - Pure solid dividers (matching real thermal print)
 * - Clean Name field (NO underscores/dashes when blank)
 * - Exact wrapping for item names (Ghar Ka Swaad / Thali on line 2)
 * - Dine In & Bill No. starting on the EXACT SAME VERTICAL LINE as Qty.
 * - Grand Total on the right, Total Qty indented
 * - Item, Qty., Price, Amount in normal (non-bold) weight
 * - Exact spacing and metadata alignment
 */
export default function Receipt({
  billData,
  paperWidth = '80mm', // '80mm' | '58mm'
  isPrintOnly = false,
}) {
  const {
    shopName = SHOP_NAME,
    billNo = '14384',
    date = '20/11/26',
    time = '20:31',
    customerName = '',
    cashier = 'biller',
    orderType = 'Dine In',
    tableNo = '6',
    paymentMode = 'Cash',
    items = [],
    totalQty = 0,
    subtotal = 0,
    grandTotal = 0,
  } = billData;

  const is58mm = paperWidth === '58mm';

  // Receipt container width styling:
  const containerClasses = is58mm
    ? 'w-[205px] text-[11px] leading-[1.25]'
    : 'w-[260px] text-[12.5px] leading-[1.3]';

  // Column widths calibrated so Dine In, Bill No. and Qty. start on the exact same vertical line
  const itemColWidth = is58mm ? 'w-[85px]' : 'w-[110px]';
  const qtyColWidth = is58mm ? 'w-[28px]' : 'w-[32px]';
  const priceColWidth = is58mm ? 'w-[44px]' : 'w-[48px]';
  const amountColWidth = is58mm ? 'w-[48px]' : 'w-[50px]';

  return (
    <div
      className={`receipt-container text-black bg-white select-none ${containerClasses} ${
        isPrintOnly ? '' : 'p-3 shadow-md border border-neutral-300 rounded-sm'
      }`}
      style={{
        color: '#000000',
        fontFamily: 'Arial, Helvetica, "Segoe UI", system-ui, sans-serif',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* 1. Shop Name */}
      <div className="text-center font-bold text-[15px] tracking-normal pt-1 pb-0.5">
        {shopName}
      </div>

      {/* 2. Payment Mode */}
      <div className="text-center font-normal text-[13px] pb-1">
        {paymentMode}
      </div>

      {/* 3. Solid Divider Line 1 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 4. Customer Name (No underscores/dashes if blank) */}
      <div className="text-left py-0.5 min-h-[22px] flex items-center">
        <span className="font-normal">Name:</span>
        {customerName ? (
          <span className="ml-2 font-medium truncate">{customerName}</span>
        ) : null}
      </div>

      {/* 5. Solid Divider Line 2 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 6. Metadata Section (Dine In & Bill No. starting in same vertical column as Qty.) */}
      <div className="py-1">
        <div className="flex items-baseline">
          <div className={`${itemColWidth} text-left shrink-0`}>Date: {date}</div>
          <div className="flex-1 text-left font-bold text-[13px]">
            {orderType === 'Dine In'
              ? `Dine In: ${tableNo || '-'}`
              : 'Takeaway'}
          </div>
        </div>
        <div className="text-left">{time}</div>
        <div className="flex items-baseline mt-0.5">
          <div className={`${itemColWidth} text-left shrink-0`}>Cashier: {cashier}</div>
          <div className="flex-1 text-left font-normal">Bill No.: {billNo}</div>
        </div>
      </div>

      {/* 7. Solid Divider Line 3 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 8. Table Header (Normal font weight, Qty. starts aligned with Dine In / Bill No.) */}
      <div className="flex justify-between items-center font-normal py-0.5">
        <div className={`${itemColWidth} text-left`}>Item</div>
        <div className={`${qtyColWidth} text-left shrink-0`}>Qty.</div>
        <div className={`${priceColWidth} text-right shrink-0`}>Price</div>
        <div className={`${amountColWidth} text-right shrink-0`}>Amount</div>
      </div>

      {/* 9. Solid Divider Line 4 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 10. Items List */}
      <div className="py-0.5 space-y-1">
        {items.length === 0 ? (
          <div className="text-center py-2 text-neutral-400 italic">
            No items in bill
          </div>
        ) : (
          items.map((item, index) => {
            const itemQty = Number(item.quantity) || 1;
            const itemPrice = Number(item.price) || 0;
            const itemAmount = (itemQty * itemPrice).toFixed(2);

            return (
              <div key={item.id || index} className="flex justify-between items-start">
                {/* Item Name (wraps onto 2nd line like "Ghar Ka Swaad" / "Thali") */}
                <div className={`${itemColWidth} text-left break-words pr-1`}>
                  <div className="font-normal leading-tight">{item.name}</div>
                  {item.note && (
                    <div className="text-[11px] leading-tight text-neutral-800">
                      {item.note.startsWith('@') ? item.note : `@${item.note}`}
                    </div>
                  )}
                </div>
                {/* Qty (centered right under Qty. header) */}
                <div className={`${qtyColWidth} text-center shrink-0 font-normal`}>
                  {itemQty}
                </div>
                {/* Price */}
                <div className={`${priceColWidth} text-right shrink-0 font-normal`}>
                  {itemPrice.toFixed(2)}
                </div>
                {/* Amount */}
                <div className={`${amountColWidth} text-right shrink-0 font-normal`}>
                  {itemAmount}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 11. Solid Divider Line 5 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 12. Totals Row (Total Qty indented) */}
      <div className="flex justify-between items-center py-0.5 font-normal">
        <div className="pl-5">Total Qty: {totalQty}</div>
        <div>
          Sub Total &nbsp;{Number(subtotal).toFixed(2)}
        </div>
      </div>

      {/* 13. Solid Divider Line 6 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 14. Grand Total (Right aligned) */}
      <div className="text-right py-0.5 font-bold text-[14px]">
        Grand Total &nbsp;₹{Number(grandTotal).toFixed(2)}
      </div>

      {/* 15. Solid Divider Line 7 */}
      <div className="border-t border-black my-1 w-full" />

      {/* 16. Footer */}
      <div className="text-center pt-0.5 pb-1 text-[12px] font-normal">
        Thanks
      </div>
    </div>
  );
}
