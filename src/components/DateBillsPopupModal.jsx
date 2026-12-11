import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  X,
  RefreshCw,
  Search,
  User,
  Receipt as ReceiptIcon,
  AlertCircle,
  Hash,
} from 'lucide-react';
import {
  fetchBillsByDateRangeFromCloud,
  fetchNextAvailableBillNumberFromCloud,
} from '../lib/supabase';
import {
  formatIsoToDDMMYY,
  getMonthRangeForIso,
  getTodayIso,
  parseBillDateToIso,
  shiftIsoDate,
} from '../utils/billNumberUtils';
import { formatCurrency } from '../utils/formatters';

function getUserBadgeStyle(username) {
  const lower = (username || '').toLowerCase();
  if (lower === 'admin') return 'bg-amber-100 text-amber-800 border-amber-300';
  if (lower === 'user1') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (lower === 'user2') return 'bg-blue-100 text-blue-800 border-blue-300';
  if (lower === 'user3') return 'bg-purple-100 text-purple-800 border-purple-300';
  return 'bg-slate-100 text-slate-800 border-slate-300';
}

export default function DateBillsPopupModal({
  selectedDate,
  onClose,
  onUseNextBillNo,
}) {
  const initialIso = useMemo(
    () => parseBillDateToIso(selectedDate) || getTodayIso(),
    [selectedDate]
  );

  const [fromIso, setFromIso] = useState(initialIso);
  const [toIso, setToIso] = useState(initialIso);
  const [bills, setBills] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCloudSynced, setIsCloudSynced] = useState(true);
  const [selectedCashier, setSelectedCashier] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nextAvailableBillNo, setNextAvailableBillNo] = useState('');
  const [fetchTick, setFetchTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadRangeBills() {
      try {
        const [rangeResult, nextBillNo] = await Promise.all([
          fetchBillsByDateRangeFromCloud(fromIso, toIso),
          fetchNextAvailableBillNumberFromCloud(),
        ]);
        if (cancelled) return;
        setBills(Array.isArray(rangeResult.bills) ? rangeResult.bills : []);
        setIsCloudSynced(Boolean(rangeResult.isCloudSynced));
        setNextAvailableBillNo(nextBillNo || '');
      } catch (err) {
        console.warn('Failed to load date range bills:', err);
        if (!cancelled) {
          setBills([]);
          setIsCloudSynced(false);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadRangeBills();
    return () => {
      cancelled = true;
    };
  }, [fromIso, toIso, fetchTick]);

  const handleFromChange = (nextFrom) => {
    if (!nextFrom) return;
    setIsLoading(true);
    setFromIso(nextFrom);
    if (toIso && nextFrom > toIso) {
      setToIso(nextFrom);
    }
  };

  const handleToChange = (nextTo) => {
    if (!nextTo) return;
    setIsLoading(true);
    setToIso(nextTo);
    if (fromIso && nextTo < fromIso) {
      setFromIso(nextTo);
    }
  };

  const applyRangePreset = (nextFrom, nextTo) => {
    setIsLoading(true);
    setFromIso(nextFrom);
    setToIso(nextTo);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setFetchTick((prev) => prev + 1);
  };

  const availableCashiers = useMemo(() => {
    const set = new Set();
    bills.forEach((b) => {
      const c = String(b.cashier || 'biller').trim().toLowerCase();
      if (c) set.add(c);
    });
    return Array.from(set).sort();
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bills.filter((bill) => {
      const billCashier = String(bill.cashier || 'biller').trim().toLowerCase();
      if (selectedCashier !== 'all' && billCashier !== selectedCashier) {
        return false;
      }
      if (q) {
        const noMatch = String(bill.bill_no ?? bill.billNo ?? '').toLowerCase().includes(q);
        const cashierMatch = billCashier.includes(q);
        if (!noMatch && !cashierMatch) return false;
      }
      return true;
    });
  }, [bills, selectedCashier, searchQuery]);

  const totalAmount = useMemo(
    () =>
      filteredBills.reduce(
        (sum, b) => sum + Number(b.grand_total ?? b.grandTotal ?? 0),
        0
      ),
    [filteredBills]
  );

  const rangeLabel = useMemo(() => {
    const startDisplay = formatIsoToDDMMYY(fromIso);
    const endDisplay = formatIsoToDDMMYY(toIso);
    if (!startDisplay) return 'Date Range';
    if (startDisplay === endDisplay) return startDisplay;
    return `${startDisplay} → ${endDisplay}`;
  }, [fromIso, toIso]);

  const minus3Iso = shiftIsoDate(initialIso, -3);
  const plus3Iso = shiftIsoDate(initialIso, 3);
  const monthRange = useMemo(() => getMonthRangeForIso(initialIso), [initialIso]);

  const isSingleDayActive = fromIso === initialIso && toIso === initialIso;
  const isPlusMinus3Active = fromIso === minus3Iso && toIso === plus3Iso;
  const isMonthActive = fromIso === monthRange.fromIso && toIso === monthRange.toIso;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-2 sm:p-4">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Bills by Date Range
                </h3>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 shrink-0">
                  {rangeLabel}
                </span>
                {isCloudSynced ? (
                  <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Cloud
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                    <AlertCircle className="w-3 h-3" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                Read-only view of all users&apos; bills (Bill #, Price &amp; Created By)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              title="Refresh bills"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date Range Picker & Presets */}
        <div className="px-4 sm:px-5 py-3 bg-amber-50/60 border-b border-amber-200/70 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span>From:</span>
              <input
                type="date"
                value={fromIso}
                onChange={(e) => handleFromChange(e.target.value)}
                className="px-2 py-1 bg-white border border-amber-300 rounded-lg font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span>To:</span>
              <input
                type="date"
                value={toIso}
                onChange={(e) => handleToChange(e.target.value)}
                className="px-2 py-1 bg-white border border-amber-300 rounded-lg font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyRangePreset(initialIso, initialIso)}
              className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                isSingleDayActive
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-amber-300 hover:bg-amber-100'
              }`}
            >
              Selected Day
            </button>
            <button
              type="button"
              onClick={() => applyRangePreset(minus3Iso, plus3Iso)}
              className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                isPlusMinus3Active
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-amber-300 hover:bg-amber-100'
              }`}
            >
              ±3 Days
            </button>
            <button
              type="button"
              onClick={() => applyRangePreset(monthRange.fromIso, monthRange.toIso)}
              className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                isMonthActive
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-amber-300 hover:bg-amber-100'
              }`}
            >
              This Month
            </button>
          </div>
        </div>

        {/* User Filter & Search */}
        <div className="px-4 sm:px-5 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCashier('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer whitespace-nowrap border ${
                selectedCashier === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Users ({bills.length})
            </button>
            {availableCashiers.map((cashierName) => (
              <button
                key={cashierName}
                type="button"
                onClick={() => setSelectedCashier(cashierName)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer whitespace-nowrap border ${
                  selectedCashier === cashierName
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cashierName}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Bill # or User..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Read-Only Bills List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50/50">
          {isLoading ? (
            <div className="h-44 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-600" />
              <span>Loading bills for {rangeLabel}...</span>
            </div>
          ) : filteredBills.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center p-6 bg-white rounded-xl border border-dashed border-slate-300">
              <ReceiptIcon className="w-9 h-9 text-slate-300 mb-2" />
              <div className="text-sm font-semibold text-slate-700">No Bills Found</div>
              <div className="text-xs text-slate-400 mt-1">
                No bills recorded for {rangeLabel}. Try expanding the date range above.
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="sm:hidden space-y-2">
                {filteredBills.map((bill, idx) => {
                  const billCashier = bill.cashier || 'biller';
                  const price = Number(bill.grand_total ?? bill.grandTotal ?? 0);
                  return (
                    <div
                      key={bill.id || `date-bill-${idx}`}
                      className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-sm text-slate-900">
                            #{bill.bill_no ?? bill.billNo}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getUserBadgeStyle(
                              billCashier
                            )}`}
                          >
                            <User className="w-2.5 h-2.5" />
                            <span>{billCashier}</span>
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {bill.date} • {bill.time}
                        </div>
                      </div>
                      <div className="text-right font-bold font-mono text-sm text-slate-900">
                        {formatCurrency(price)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 px-4">Bill #</th>
                      <th className="py-2.5 px-4">Date &amp; Time</th>
                      <th className="py-2.5 px-4">Created By</th>
                      <th className="py-2.5 px-4 text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBills.map((bill, idx) => {
                      const billCashier = bill.cashier || 'biller';
                      const price = Number(bill.grand_total ?? bill.grandTotal ?? 0);
                      return (
                        <tr key={bill.id || `date-row-${idx}`} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-bold font-mono text-slate-900">
                            #{bill.bill_no ?? bill.billNo}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            <span>{bill.date}</span>
                            {bill.time ? (
                              <span className="ml-2 text-[11px] text-slate-400">{bill.time}</span>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getUserBadgeStyle(
                                billCashier
                              )}`}
                            >
                              <User className="w-3 h-3" />
                              <span>{billCashier}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold font-mono text-slate-900 whitespace-nowrap">
                            {formatCurrency(price)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="text-slate-600">
            <strong className="text-slate-900">{filteredBills.length}</strong>{' '}
            {filteredBills.length === 1 ? 'bill' : 'bills'} • Total:{' '}
            <strong className="text-slate-900 font-mono">{formatCurrency(totalAmount)}</strong>
          </div>

          <div className="flex items-center gap-2">
            {typeof onUseNextBillNo === 'function' && (
              <button
                type="button"
                onClick={() => onUseNextBillNo(nextAvailableBillNo)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-2xs cursor-pointer transition-colors"
              >
                <Hash className="w-3.5 h-3.5" />
                <span>
                  Use Next Bill # {nextAvailableBillNo ? `(#${nextAvailableBillNo})` : ''}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
