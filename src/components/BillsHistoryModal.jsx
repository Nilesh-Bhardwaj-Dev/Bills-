import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  fetchBillsFromCloud,
  deleteBillFromCloud,
} from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import {
  X,
  Search,
  Printer,
  CheckSquare,
  Square,
  Trash2,
  ExternalLink,
  RefreshCw,
  Clock,
  CheckCircle2,
  Layers,
  AlertCircle,
  Receipt as ReceiptIcon,
  User,
  Users,
  Shield,
  UserCheck,
} from 'lucide-react';

export default function BillsHistoryModal({
  isOpen,
  onClose,
  onLoadBill,
  onPrintSingleBill,
  onBatchPrint,
  refreshTrigger,
  paperWidth = '80mm',
  setPaperWidth,
}) {
  const { currentUser, isAdmin, users } = useAuth();

  const [bills, setBills] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(true);
  const [_cloudError, setCloudError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'saved' | 'printed'
  const [selectedUserFilter, setSelectedUserFilter] = useState('all'); // 'all' | username
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Load bills from Supabase / cache (admin sees all, cashiers only fetch their own)
  const loadBills = useCallback(async () => {
    const myUsername = (currentUser?.username || '').trim().toLowerCase();
    if (!isAdmin && !myUsername) {
      setBills([]);
      return;
    }

    setIsLoading(true);
    try {
      const data = await fetchBillsFromCloud({
        status: 'all',
        searchQuery: '',
        cashier: isAdmin ? 'all' : myUsername,
        limit: 300,
      });
      setBills(data || []);
      setIsCloudSynced(data?.isCloudSynced ?? true);
      setCloudError(data?.cloudError ?? null);
    } catch (err) {
      console.error('Failed to load bills:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, currentUser]);

  useEffect(() => {
    if (isOpen) {
      loadBills();
      setSelectedIds([]);
      if (!isAdmin && currentUser?.username) {
        setSelectedUserFilter(currentUser.username.trim().toLowerCase());
      } else {
        setSelectedUserFilter('all');
      }
    }
  }, [isOpen, loadBills, refreshTrigger, isAdmin, currentUser]);

  // List of all distinct cashiers from registered users + existing bills
  const availableCashiers = useMemo(() => {
    const map = new Map();
    if (Array.isArray(users)) {
      users.forEach((u) => {
        const cleanUsername = (u.username || '').trim().toLowerCase();
        if (cleanUsername) {
          map.set(cleanUsername, {
            username: cleanUsername,
            name: u.name || u.username,
            role: u.role || 'biller',
          });
        }
      });
    }
    bills.forEach((b) => {
      const c = (b.cashier || 'biller').trim().toLowerCase();
      if (!map.has(c)) {
        map.set(c, {
          username: c,
          name: c === 'biller' ? 'Biller' : c,
          role: c === 'admin' ? 'admin' : 'biller',
        });
      }
    });

    return Array.from(map.values());
  }, [users, bills]);

  // User-wise sales statistics
  const userStats = useMemo(() => {
    const stats = {};
    availableCashiers.forEach((c) => {
      stats[c.username] = { count: 0, total: 0 };
    });

    bills.forEach((b) => {
      const c = (b.cashier || 'biller').trim().toLowerCase();
      if (!stats[c]) {
        stats[c] = { count: 0, total: 0 };
      }
      stats[c].count += 1;
      stats[c].total += Number(b.grand_total || b.grandTotal || 0);
    });

    return stats;
  }, [bills, availableCashiers]);

  // Scope bills by user role/filter + search query (before status tab filtering)
  const scopedBills = useMemo(() => {
    const myName = (currentUser?.username || '').trim().toLowerCase();
    const targetUser = selectedUserFilter.trim().toLowerCase();

    return bills.filter((bill) => {
      const billCashier = (bill.cashier || '').trim().toLowerCase();

      // 1. User Filter
      if (!isAdmin) {
        if (!myName || billCashier !== myName) return false;
      } else if (targetUser !== 'all') {
        if (billCashier !== targetUser) return false;
      }

      // 2. Search Query
      if (searchQuery && searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchNo = String(bill.bill_no || bill.billNo || '').toLowerCase().includes(q);
        const matchCust = String(bill.customer_name || bill.customerName || '').toLowerCase().includes(q);
        const matchCashier = String(bill.cashier || '').toLowerCase().includes(q);
        if (!matchNo && !matchCust && !matchCashier) return false;
      }

      return true;
    });
  }, [bills, isAdmin, currentUser, selectedUserFilter, searchQuery]);

  // Apply status tab filter on top of scoped bills
  const filteredBills = useMemo(() => {
    if (activeTab === 'all') return scopedBills;
    return scopedBills.filter((bill) => bill.status === activeTab);
  }, [scopedBills, activeTab]);

  // Aggregated totals (tab counts come from scopedBills; footer totals come from filteredBills)
  const currentViewStats = useMemo(() => {
    const totalRevenue = filteredBills.reduce(
      (sum, b) => sum + Number(b.grand_total || b.grandTotal || 0),
      0
    );
    const tabSaved = scopedBills.filter((b) => b.status === 'saved').length;
    const tabPrinted = scopedBills.filter((b) => b.status === 'printed').length;

    return {
      totalBills: filteredBills.length,
      totalRevenue,
      tabAll: scopedBills.length,
      tabSaved,
      tabPrinted,
    };
  }, [scopedBills, filteredBills]);

  // Handle Select All
  const handleSelectAll = () => {
    if (selectedIds.length === filteredBills.length && filteredBills.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredBills.map((b) => b.id));
    }
  };

  // Toggle single item selection
  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Delete bill action
  const handleDelete = async (id) => {
    await deleteBillFromCloud(id);
    setBills((prev) => prev.filter((b) => b.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    setDeleteConfirmId(null);
  };

  // Batch Print Selected Bills
  const handleTriggerBatchPrint = () => {
    const selectedBills = filteredBills.filter((b) => selectedIds.includes(b.id));
    if (selectedBills.length === 0) return;
    onBatchPrint(selectedBills);
  };

  // Badge color helper
  const getUserBadgeStyle = (username) => {
    const lower = (username || '').toLowerCase();
    if (lower === 'admin') return 'bg-amber-100 text-amber-800 border-amber-300';
    if (lower === 'user1') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (lower === 'user2') return 'bg-blue-100 text-blue-800 border-blue-300';
    if (lower === 'user3') return 'bg-purple-100 text-purple-800 border-purple-300';
    return 'bg-slate-100 text-slate-800 border-slate-300';
  };

  // Paper format selector helper (used in toolbar and filter bar)
  const renderPaperSelector = () => {
    if (typeof setPaperWidth !== 'function') return null;
    const options = [
      { id: '80mm', label: '80mm', title: '80mm Thermal Paper' },
      { id: '58mm', label: '58mm', title: '58mm Thermal Paper' },
      { id: 'a4', label: 'A4 (80mm)', title: 'Print multiple 80mm bills per A4 sheet' },
    ];
    return (
      <div className="flex items-center bg-white p-0.5 rounded-lg border border-amber-300 shadow-2xs">
        <span className="text-[10px] font-semibold text-amber-900 px-1.5 select-none">
          Paper:
        </span>
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setPaperWidth(opt.id)}
            title={opt.title}
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              paperWidth === opt.id
                ? 'bg-amber-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-0 sm:p-4 md:p-6 animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-6xl h-full sm:h-[92vh] sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <ReceiptIcon className="w-5 h-5" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {isAdmin ? 'All Bills' : 'My Previous Bills'}
                </h2>
                {isCloudSynced ? (
                  <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                    Cloud Synced
                  </span>
                ) : (
                  <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 shrink-0">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate hidden sm:block">
                {isAdmin
                  ? "View all users' bills or filter by cashier, reprint, and batch print."
                  : `Logged in as ${currentUser?.name || currentUser?.username}.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={loadBills}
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
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ADMIN USER SELECTOR SECTION */}
        {isAdmin ? (
          <div className="bg-gradient-to-r from-amber-50/70 via-slate-50 to-amber-50/50 px-3 sm:px-6 py-2.5 sm:py-3 border-b border-slate-200 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Users className="w-3.5 h-3.5 text-amber-700" />
                <span>Filter by User:</span>
              </div>

              {/* User Dropdown */}
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedUserFilter}
                  onChange={(e) => setSelectedUserFilter(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs max-w-[200px] truncate"
                >
                  <option value="all">🌟 All Bills ({bills.length})</option>
                  {availableCashiers.map((c) => {
                    const stats = userStats[c.username] || { count: 0, total: 0 };
                    return (
                      <option key={c.username} value={c.username}>
                        {c.name || c.username} ({stats.count} bills - {formatCurrency(stats.total)})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Interactive User Pills Bar - Horizontally scrollable on mobile */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1 text-xs no-scrollbar -mx-1 px-1">
              <button
                type="button"
                onClick={() => setSelectedUserFilter('all')}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs shrink-0 text-xs ${
                  selectedUserFilter === 'all'
                    ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-600/30'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                <span>All Bills</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    selectedUserFilter === 'all' ? 'bg-amber-700 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {bills.length}
                </span>
              </button>

              {availableCashiers.map((c) => {
                const isSelected = selectedUserFilter.toLowerCase() === c.username.toLowerCase();
                const stats = userStats[c.username] || { count: 0, total: 0 };
                const isAdminRole = c.role === 'admin' || c.username === 'admin';

                return (
                  <button
                    key={c.username}
                    type="button"
                    onClick={() => setSelectedUserFilter(c.username)}
                    className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs shrink-0 text-xs ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/30'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isAdminRole ? (
                      <Shield className={`w-3 h-3 ${isSelected ? 'text-amber-400' : 'text-amber-600'}`} />
                    ) : (
                      <UserCheck className={`w-3 h-3 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`} />
                    )}
                    <span>{c.name || c.username}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? 'bg-slate-700 text-amber-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {stats.count} • {formatCurrency(stats.total)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50 px-4 py-2 border-b border-emerald-200 flex items-center justify-between text-xs text-emerald-900 shrink-0">
            <div className="flex items-center gap-1.5 font-medium">
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Shift: <strong>{currentUser?.name || currentUser?.username}</strong>
              </span>
            </div>
            <div className="font-bold text-emerald-800">
              {currentViewStats.totalBills} bills • {formatCurrency(currentViewStats.totalRevenue)}
            </div>
          </div>
        )}

        {/* Filter Tabs & Search Bar */}
        <div className="px-3 sm:px-6 py-2 sm:py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl text-xs font-medium border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({currentViewStats.tabAll})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === 'saved'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'text-amber-800 hover:text-amber-950'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>Pending ({currentViewStats.tabSaved})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('printed')}
              className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === 'printed'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-emerald-800 hover:text-emerald-950'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Printed ({currentViewStats.tabPrinted})</span>
            </button>
          </div>

          {/* Quick Search & Active Paper Format */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1 justify-end">
            {selectedIds.length === 0 && renderPaperSelector()}
            <div className="relative w-full sm:w-auto sm:min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Bill #, Customer, Cashier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* Batch Action Toolbar */}
        {selectedIds.length > 0 && (
          <div className="bg-amber-50 px-4 py-2 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs animate-in slide-in-from-top-1 shrink-0">
            <div className="flex items-center gap-1.5 text-amber-900 font-semibold">
              <Layers className="w-3.5 h-3.5 text-amber-700" />
              <span>{selectedIds.length} selected</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {renderPaperSelector()}

              <button
                type="button"
                onClick={handleTriggerBatchPrint}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs cursor-pointer text-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  {paperWidth === 'a4'
                    ? `A4 Preview & Print (${selectedIds.length})`
                    : `Batch Print (${selectedIds.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer text-xs"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Bills Container */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-50/50">
          {isLoading ? (
            <div className="h-48 sm:h-64 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-600" />
              <span>Loading bills...</span>
            </div>
          ) : filteredBills.length === 0 ? (
            <div className="h-48 sm:h-64 flex flex-col items-center justify-center text-center p-6 bg-white rounded-2xl border border-dashed border-slate-300">
              <ReceiptIcon className="w-10 h-10 text-slate-300 mb-2" />
              <h3 className="text-sm font-semibold text-slate-700">No Bills Found</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                {!isAdmin
                  ? `No saved or printed bills found for ${currentUser?.name || currentUser?.username}.`
                  : selectedUserFilter !== 'all'
                    ? `No bills found for cashier "${selectedUserFilter}".`
                    : 'No bills recorded yet.'}
              </p>
            </div>
          ) : (
            <>
              {/* MOBILE CARDS VIEW (sm:hidden) */}
              <div className="sm:hidden space-y-2.5">
                {filteredBills.map((bill) => {
                  const isSelected = selectedIds.includes(bill.id);
                  const isSaved = bill.status === 'saved';
                  const billCashier = bill.cashier || 'biller';
                  const itemCount = bill.items ? bill.items.length : 0;
                  const itemsPreview = bill.items
                    ? bill.items.map((it) => `${it.name} (x${it.quantity})`).join(', ')
                    : '';

                  return (
                    <div
                      key={bill.id}
                      className={`p-3 bg-white rounded-xl border transition-all shadow-2xs space-y-2.5 ${
                        isSelected ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200'
                      }`}
                    >
                      {/* Top Header: Select, Bill #, Status, Cashier */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSelect(bill.id)}
                            className="text-slate-400 hover:text-amber-600 cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-amber-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                          <span className="font-bold text-slate-900 font-mono text-sm">
                            #{bill.bill_no || bill.billNo}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold border ${getUserBadgeStyle(
                              billCashier
                            )}`}
                          >
                            <User className="w-2.5 h-2.5" />
                            <span>{billCashier}</span>
                          </span>
                        </div>

                        {/* Status badge */}
                        <div>
                          {isSaved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              <Clock className="w-2.5 h-2.5 text-amber-600" />
                              <span>Saved</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Printed</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Info Row: Customer, Table, Items */}
                      <div className="text-xs space-y-1">
                        <div className="flex justify-between text-slate-700">
                          <span className="font-medium">{bill.customer_name || 'Walk-in'}</span>
                          <span className="text-[11px] text-slate-400">
                            {bill.order_type || 'Dine In'} • T-{bill.table_no || '1'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate" title={itemsPreview}>
                          <span className="font-semibold text-slate-700">{itemCount} items: </span>
                          <span>{itemsPreview}</span>
                        </div>
                      </div>

                      {/* Bottom Row: Amount + Actions */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <div>
                          <div className="text-[10px] text-slate-400">{bill.date} • {bill.time}</div>
                          <div className="text-base font-bold text-slate-900 font-mono">
                            {formatCurrency(bill.grand_total || bill.grandTotal)}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onLoadBill(bill)}
                            className="p-2 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer"
                            title="Open in POS"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintSingleBill(bill)}
                            className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer"
                            title="Print Receipt"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {deleteConfirmId === bill.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(bill.id)}
                              className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Sure?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(bill.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP / TABLET FULL TABLE (hidden sm:block) */}
              <div className="hidden sm:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-3 w-10 text-center">
                          <button
                            type="button"
                            onClick={handleSelectAll}
                            className="text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            {selectedIds.length === filteredBills.length && filteredBills.length > 0 ? (
                              <CheckSquare className="w-4 h-4 text-amber-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </th>
                        <th className="py-3 px-3">Bill #</th>
                        <th className="py-3 px-3">Date & Time</th>
                        <th className="py-3 px-3">Created By</th>
                        <th className="py-3 px-3">Customer / Table</th>
                        <th className="py-3 px-3">Items Summary</th>
                        <th className="py-3 px-3">Pay Mode</th>
                        <th className="py-3 px-3 text-right">Grand Total</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBills.map((bill) => {
                        const isSelected = selectedIds.includes(bill.id);
                        const isSaved = bill.status === 'saved';
                        const itemCount = bill.items ? bill.items.length : 0;
                        const itemsPreview = bill.items
                          ? bill.items.map((it) => `${it.name} (x${it.quantity})`).join(', ')
                          : '';
                        const billCashier = bill.cashier || 'biller';

                        return (
                          <tr
                            key={bill.id}
                            className={`hover:bg-slate-50 transition-colors ${
                              isSelected ? 'bg-amber-50/60' : ''
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleSelect(bill.id)}
                                className="text-slate-400 hover:text-amber-600 cursor-pointer"
                              >
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-amber-600" />
                                ) : (
                                  <Square className="w-4 h-4" />
                                )}
                              </button>
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900 font-mono">
                              #{bill.bill_no || bill.billNo}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                              <div>{bill.date}</div>
                              <div className="text-[10px] text-slate-400">{bill.time}</div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getUserBadgeStyle(
                                  billCashier
                                )}`}
                              >
                                <User className="w-3 h-3" />
                                <span>{billCashier}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-slate-800">
                                {bill.customer_name || bill.customerName || 'Walk-in'}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {bill.order_type || 'Dine In'} • T-{bill.table_no || '1'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 max-w-[180px] truncate" title={itemsPreview}>
                              <span className="font-semibold text-slate-700">{itemCount} items: </span>
                              <span className="text-slate-500">{itemsPreview}</span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-600">
                              {bill.payment_mode || 'Cash'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono whitespace-nowrap">
                              {formatCurrency(bill.grand_total || bill.grandTotal)}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              {isSaved ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  <span>Saved</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Printed</span>
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onLoadBill(bill)}
                                  className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                  title="Open in POS"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPrintSingleBill(bill)}
                                  className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                  title="Print Receipt"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                                {deleteConfirmId === bill.id ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(bill.id)}
                                    className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                                  >
                                    Confirm?
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(bill.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div>
            Total: <strong className="text-slate-900 font-mono">{formatCurrency(currentViewStats.totalRevenue)}</strong> ({filteredBills.length} bills)
          </div>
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
  );
}
