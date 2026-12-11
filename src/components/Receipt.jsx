import React from 'react';
import { DEFAULT_CASHIER, SHOP_NAME } from '../utils/constants';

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
  paperWidth = '80mm', // '80mm' | '58mm' | 'a4'
  isPrintOnly = false,
}) {
  const {
    shopName = SHOP_NAME,
    billNo = '14384',
    date = '20/11/26',
    time = '20:31',
    customerName = '',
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
  // 64mm printable width corresponds to ~242px in 96 DPI CSS (centered inside 80mm box on A4)
  const containerClasses = is58mm
    ? 'w-[205px] text-[11px] leading-[1.2]'
    : 'w-[242px] text-[12px] leading-[1.25]';

  // Column widths calibrated so Dine In, Bill No. and Qty. start on the EXACT SAME VERTICAL LINE
  // itemColWidth calibrated to ~106px so "Ghar Ka Swaad" fits line 1 and "Thali" wraps to line 2
  const itemColWidth = is58mm ? 'w-[85px]' : 'w-[106px]';
  const qtyColWidth = is58mm ? 'w-[24px]' : 'w-[28px]';
  const priceColWidth = is58mm ? 'w-[44px]' : 'w-[48px]';
  const amountColWidth = is58mm ? 'w-[48px]' : 'w-[54px]';

  return (
    <div
      className={`receipt-container text-black bg-white select-none ${containerClasses} ${
        isPrintOnly ? '' : 'p-3 shadow-md border border-neutral-300 rounded-sm'
      }`}
      style={{
        color: '#000000',
        fontFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
        letterSpacing: is58mm ? '0.95px' : '1.15px',
        wordSpacing: is58mm ? '1px' : '1.5px',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* 1. Shop Name */}
      <div className={`text-center font-bold ${is58mm ? 'text-[14.5px]' : 'text-[15.5px]'} pt-1 pb-0.5`}>
        {shopName}
      </div>

      {/* 2. Payment Mode */}
      <div className="text-center font-normal text-[13px] pb-1">
        {paymentMode}
      </div>

      {/* 3. Solid Divider Line 1 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 4. Customer Name (No underscores/dashes if blank) */}
      <div className="text-left py-0.5 min-h-[20px] flex items-center">
        <span className="font-normal">Name:</span>
        {customerName ? (
          <span className="ml-2 font-medium truncate">{customerName}</span>
        ) : null}
      </div>

      {/* 5. Solid Divider Line 2 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 6. Metadata Section (Dine In & Bill No. starting in same vertical column as Qty.) */}
      <div className="py-0.5 space-y-0.5">
        <div className="flex items-baseline">
          <div className={`${itemColWidth} text-left shrink-0 whitespace-nowrap`}>Date: {date}</div>
          <div className="flex-1 text-left font-bold text-[13px] whitespace-nowrap">
            {orderType === 'Dine In'
              ? `Dine In: ${tableNo || '-'}`
              : 'Takeaway'}
          </div>
        </div>
        <div className="text-left">{time}</div>
        <div className="flex items-baseline">
          <div className={`${itemColWidth} text-left shrink-0 whitespace-nowrap`}>Cashier: {DEFAULT_CASHIER}</div>
          <div className="flex-1 text-left font-normal whitespace-nowrap">Bill No.: {billNo}</div>
        </div>
      </div>

      {/* 7. Solid Divider Line 3 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 8. Table Header (Normal font weight, Qty. starts aligned with Dine In / Bill No.) */}
      <div className="flex justify-between items-center font-normal py-0.5">
        <div className={`${itemColWidth} text-left`}>Item</div>
        <div className={`${qtyColWidth} text-center shrink-0 whitespace-nowrap`}>Qty.</div>
        <div className={`${priceColWidth} text-right shrink-0 whitespace-nowrap`}>Price</div>
        <div className={`${amountColWidth} text-right shrink-0 whitespace-nowrap`}>Amount</div>
      </div>

      {/* 9. Solid Divider Line 4 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 10. Items List (Reduced vertical white space between items) */}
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
                {/* Item Name (wraps naturally onto line 2 e.g. "Ghar Ka Swaad" / "Thali") */}
                <div className={`${itemColWidth} text-left break-words pr-1`}>
                  <div className="font-normal leading-tight">{item.name}</div>
                  {item.note && (
                    <div className="text-[11.5px] leading-tight text-neutral-800">
                      {item.note.startsWith('@') ? item.note : item.note}
                    </div>
                  )}
                </div>
                {/* Qty (centered right under Qty. header) */}
                <div className={`${qtyColWidth} text-center shrink-0 font-normal whitespace-nowrap`}>
                  {itemQty}
                </div>
                {/* Price */}
                <div className={`${priceColWidth} text-right shrink-0 font-normal whitespace-nowrap`}>
                  {itemPrice.toFixed(2)}
                </div>
                {/* Amount */}
                <div className={`${amountColWidth} text-right shrink-0 font-normal whitespace-nowrap`}>
                  {itemAmount}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 11. Solid Divider Line 5 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 12. Totals Row (Total Qty moved little right, Sub Total balanced, Amount aligned) */}
      <div className="flex items-center justify-between py-0.5 font-normal">
        <div className="shrink-0 pl-3.5 whitespace-nowrap">Total Qty: {totalQty}</div>
        <div className="flex-1 text-right pr-3 whitespace-nowrap">Sub Total</div>
        <div className={`${amountColWidth} text-right shrink-0 whitespace-nowrap`}>
          {Number(subtotal).toFixed(2)}
        </div>
      </div>

      {/* 13. Solid Divider Line 6 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 14. Grand Total (Right aligned) */}
      <div className={`text-right py-0.5 font-bold ${is58mm ? 'text-[12.5px]' : 'text-[13.5px]'}`}>
        Grand Total &nbsp;₹{Number(grandTotal).toFixed(2)}
      </div>

      {/* 15. Solid Divider Line 7 */}
      <div className="border-t-2 border-black my-0.5 w-full" />

      {/* 16. Footer */}
      <div className="text-center pt-1 pb-1 text-[12px] font-normal">
        Thanks
      </div>
    </div>
  );
}
