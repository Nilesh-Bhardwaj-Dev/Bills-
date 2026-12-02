import React, { useRef } from 'react';
import {
  Utensils,
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
  Calendar,
  Clock,
  User,
  Hash,
  RotateCw,
} from 'lucide-react';
import { DEFAULT_CASHIER, ORDER_TYPES, PAYMENT_MODES } from '../utils/constants';

// Convert DD/MM/YY (or DD/MM/YYYY) to YYYY-MM-DD
function toIsoDate(dStr) {
  if (!dStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return dStr;
  const parts = dStr.split('/');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    let year = parts[2];
    if (year.length === 2) {
      year = Number(year) > 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month}-${day}`;
  }
  return '';
}

// Convert YYYY-MM-DD to DD/MM/YY
function fromIsoToDDMMYY(isoStr) {
  if (!isoStr) return '';
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year.slice(-2)}`;
  }
  return '';
}

export default function BillDetailsForm({
  billNo,
  setBillNo,
  date,
  setDate,
  time,
  setTime,
  customerName,
  setCustomerName,
  orderType,
  setOrderType,
  tableNo,
  setTableNo,
  paymentMode,
  setPaymentMode,
  cashier = DEFAULT_CASHIER,
  setCashier: _setCashier,
  isAdmin = false,
  onRefreshDateTime,
}) {
  const quickTables = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '12', '14'];
  const datePickerRef = useRef(null);

  const handleOpenCalendar = () => {
    try {
      if (datePickerRef.current) {
        if (typeof datePickerRef.current.showPicker === 'function') {
          datePickerRef.current.showPicker();
        } else {
          datePickerRef.current.focus();
        }
      }
    } catch (err) {
      console.warn('Could not open date picker:', err);
    }
  };

  const handleNativeDateChange = (e) => {
    const isoVal = e.target.value;
    if (isoVal) {
      setDate(fromIsoToDDMMYY(isoVal));
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between pb-2.5 mb-3 sm:mb-4 border-b border-slate-100">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Hash className="w-4 h-4 text-amber-600" />
          <span>Bill Information</span>
        </h2>
        <button
          type="button"
          onClick={onRefreshDateTime}
          className="text-[11px] sm:text-xs font-medium text-slate-500 hover:text-amber-600 flex items-center gap-1 transition-colors cursor-pointer"
          title="Update to current time"
        >
          <RotateCw className="w-3 h-3" />
          <span>Refresh Time</span>
        </button>
      </div>

      <div className="space-y-3 sm:space-y-4 text-xs">
        {/* Bill No, Date, Time & Cashier row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Bill No */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Bill No.
            </label>
            <div className="relative">
              <input
                type="text"
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
                className="w-full pl-7 pr-2 py-2 sm:py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono font-bold text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[38px] sm:min-h-0"
                placeholder="14384"
              />
              <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Date */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-medium text-slate-700">
                Date (DD/MM/YY)
              </label>
              <button
                type="button"
                onClick={handleOpenCalendar}
                className="text-[10px] text-amber-600 hover:text-amber-700 font-semibold cursor-pointer"
              >
                Calendar ▾
              </button>
            </div>
            <div className="relative group">
              {/* Hidden native date input for browser calendar picker */}
              <input
                ref={datePickerRef}
                type="date"
                value={toIsoDate(date)}
                onChange={handleNativeDateChange}
                tabIndex={-1}
                aria-hidden="true"
                className="absolute inset-0 opacity-0 pointer-events-none w-full h-full"
              />
              <input
                type="text"
                value={date}
                onClick={handleOpenCalendar}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-7 pr-8 py-2 sm:py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[38px] sm:min-h-0 cursor-pointer hover:border-amber-400"
                placeholder="DD/MM/YY"
                title="Click to select date from calendar"
              />
              <button
                type="button"
                onClick={handleOpenCalendar}
                className="w-7 h-full absolute left-0 top-0 flex items-center justify-center text-slate-400 hover:text-amber-600 cursor-pointer transition-colors"
                title="Click to open calendar"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleOpenCalendar}
                className="w-7 h-full absolute right-0 top-0 flex items-center justify-center text-amber-600 hover:text-amber-700 cursor-pointer transition-colors"
                title="Click to select date from calendar"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Time */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Time (HH:MM)
            </label>
            <div className="relative">
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full pl-7 pr-2 py-2 sm:py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[38px] sm:min-h-0"
                placeholder="20:31"
              />
              <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Cashier / User */}
          <div>
            <div className="flex items-center justify-between gap-1 mb-1">
              <label className="font-medium text-slate-700 shrink-0">
                Cashier
              </label>
              {isAdmin && cashier && (
                <span className="text-[10px] text-amber-700 font-semibold truncate" title={`Created by ${cashier}`}>
                  Created by: {cashier}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                value={DEFAULT_CASHIER}
                readOnly
                className="w-full pl-7 pr-2 py-2 sm:py-1.5 border border-slate-200 rounded-lg font-semibold text-xs outline-none transition-all min-h-[38px] sm:min-h-0 bg-slate-100 text-slate-600 cursor-not-allowed"
                placeholder={DEFAULT_CASHIER}
                title={`Receipt cashier is always '${DEFAULT_CASHIER}'`}
              />
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* Customer Name */}
        <div>
          <label className="block font-medium text-slate-700 mb-1">
            Customer Name <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rajesh Kumar (or leave blank)"
              className="w-full pl-8 pr-3 py-2 text-base sm:text-xs border border-slate-200 rounded-lg text-slate-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[40px] sm:min-h-0 font-medium"
            />
            <User className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Order Type: Dine In vs Takeaway */}
        <div>
          <label className="block font-medium text-slate-700 mb-1.5">
            Order Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOrderType(ORDER_TYPES.DINE_IN)}
              className={`flex items-center justify-center gap-2 py-2.5 sm:py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] sm:min-h-0 ${
                orderType === ORDER_TYPES.DINE_IN
                  ? 'bg-amber-50 border-amber-500 text-amber-800 shadow-xs ring-1 ring-amber-500'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Utensils className="w-4 h-4 text-amber-600" />
              <span>Dine In</span>
            </button>
            <button
              type="button"
              onClick={() => setOrderType(ORDER_TYPES.TAKEAWAY)}
              className={`flex items-center justify-center gap-2 py-2.5 sm:py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] sm:min-h-0 ${
                orderType === ORDER_TYPES.TAKEAWAY
                  ? 'bg-amber-50 border-amber-500 text-amber-800 shadow-xs ring-1 ring-amber-500'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ShoppingBag className="w-4 h-4 text-amber-600" />
              <span>Takeaway</span>
            </button>
          </div>
        </div>

        {/* Table Number (Only if Dine In is selected) */}
        {orderType === ORDER_TYPES.DINE_IN && (
          <div className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-800">
                Table Number {tableNo ? <span className="text-amber-600 font-bold">*{tableNo}</span> : <span className="text-slate-400 font-normal text-xs">(None selected)</span>}
              </label>
              <input
                type="text"
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                placeholder="e.g. 1"
                className="w-16 px-2 py-1 text-center font-bold text-xs bg-white border border-amber-300 rounded-md text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            {/* Quick table buttons - Horizontally scrollable on mobile */}
            <div className="flex overflow-x-auto sm:flex-wrap pb-1 gap-1.5 no-scrollbar -mx-0.5 px-0.5">
              {quickTables.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTableNo(tableNo === t ? '' : t)}
                  className={`w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 ${
                    tableNo === t
                      ? 'bg-amber-600 text-white font-bold shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-100 hover:border-amber-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Payment Mode */}
        <div>
          <label className="block font-medium text-slate-700 mb-1.5">
            Payment Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_MODES.map((mode) => {
              const isSelected = paymentMode === mode.id;
              let Icon = Banknote;
              if (mode.id === 'UPI') Icon = Smartphone;
              if (mode.id === 'Card') Icon = CreditCard;

              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setPaymentMode(mode.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 sm:py-2 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] sm:min-h-0 ${
                    isSelected
                      ? 'bg-amber-50 border-amber-500 text-amber-800 shadow-xs ring-1 ring-amber-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
