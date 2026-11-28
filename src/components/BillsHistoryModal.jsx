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
}) {
  const { currentUser, isAdmin, users } = useAuth();

  const [bills, setBills] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(true);
  const [cloudError, setCloudError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'saved' | 'printed'
  const [selectedUserFilter, setSelectedUserFilter] = useState('all'); // 'all' | username
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Load all bills from Supabase / cache
  const loadBills = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchBillsFromCloud({
        status: 'all',
        searchQuery: '',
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
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadBills();
      setSelectedIds([]);
      // Default filter: non-admins see their own bills; admins start with 'all'
      if (!isAdmin && currentUser?.username) {
        setSelectedUserFilter(currentUser.username.toLowerCase());
      } else {
        setSelectedUserFilter('all');
      }
    }
  }, [isOpen, loadBills, refreshTrigger, isAdmin, currentUser]);

  // List of all distinct cashiers from registered users + existing bills
  const availableCashiers = useMemo(() => {
    const map = new Map();
    // 1. Registered users
    if (Array.isArray(users)) {
      users.forEach((u) => {
        if (u.username) {
          map.set(u.username.toLowerCase(), {
            username: u.username.toLowerCase(),
            name: u.name || u.username,
            role: u.role || 'biller',
          });
        }
      });
    }
    // 2. Any cashiers appearing in bills
    bills.forEach((b) => {
      const c = (b.cashier || 'admin').toLowerCase();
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
      const c = (b.cashier || 'admin').toLowerCase();
      if (!stats[c]) {
        stats[c] = { count: 0, total: 0 };
      }
      stats[c].count += 1;
      stats[c].total += Number(b.grand_total || b.grandTotal || 0);
    });

    return stats;
  }, [bills, availableCashiers]);

  // Filter bills by selected user, status tab, and search query
  const filteredBills = useMemo(() => {
    return bills.filter((bill) => {
      // 1. User Filter
      if (!isAdmin) {
        // Non-admin can only see their own bills
        const myName = (currentUser?.username || '').toLowerCase();
        const billCashier = (bill.cashier || '').toLowerCase();
        if (billCashier !== myName) return false;
      } else if (selectedUserFilter !== 'all') {
        const billCashier = (bill.cashier || '').toLowerCase();
        if (billCashier !== selectedUserFilter.toLowerCase()) return false;
      }

      // 2. Status Tab Filter
      if (activeTab !== 'all') {
        if (bill.status !== activeTab) return false;
      }

      // 3. Search Query
      if (searchQuery && searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchNo = String(bill.bill_no || bill.billNo || '').toLowerCase().includes(q);
        const matchCust = String(bill.customer_name || bill.customerName || '').toLowerCase().includes(q);
        const matchCashier = String(bill.cashier || '').toLowerCase().includes(q);
        if (!matchNo && !matchCust && !matchCashier) return false;
      }

      return true;
    });
  }, [bills, isAdmin, currentUser, selectedUserFilter, activeTab, searchQuery]);

  // Aggregated totals for the current filtered view
  const currentViewStats = useMemo(() => {
    const totalRevenue = filteredBills.reduce(
      (sum, b) => sum + Number(b.grand_total || b.grandTotal || 0),
      0
    );
    const saved = filteredBills.filter((b) => b.status === 'saved').length;
    const printed = filteredBills.filter((b) => b.status === 'printed').length;

    return {
      totalBills: filteredBills.length,
      totalRevenue,
      saved,
      printed,
    };
  }, [filteredBills]);

  // Handle Select All (for filtered bills)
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

  // Helper for badge color by username
  const getUserBadgeStyle = (username) => {
    const lower = (username || '').toLowerCase();
    if (lower === 'admin') {
      return 'bg-amber-100 text-amber-800 border-amber-300';
    }
    if (lower === 'user1') {
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
    if (lower === 'user2') {
      return 'bg-blue-100 text-blue-800 border-blue-300';
    }
    if (lower === 'user3') {
      return 'bg-purple-100 text-purple-800 border-purple-300';
    }
    return 'bg-slate-100 text-slate-800 border-slate-300';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-6xl h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm">
              <ReceiptIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {isAdmin ? 'All Bills & User Archive' : 'My Previous Bills'}
                </h2>
                {isCloudSynced ? (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Cloud Synced
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    <span>Local Offline Cache</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {isAdmin
                  ? 'View all bills or filter user-wise (user1, user2, admin), search, and batch print receipts.'
                  : `Logged in as ${currentUser?.name || currentUser?.username}. Viewing bills created during your shift.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadBills}
              disabled={isLoading}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              title="Refresh bills from cloud database"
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

        {/* Offline / Cloud Alert Banner */}
        {!isCloudSynced && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <div>
                <span className="font-bold">Cloud Permission Error: </span>
                <span>
                  Supabase returned error: <em>"{cloudError || 'permission denied for table bills'}"</em>.
                  Your bills are safely stored in your browser's local cache.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ADMIN USER SELECTOR SECTION: Select-wise filter (All Bills, user1, user2, admin, etc.) */}
        {isAdmin ? (
          <div className="bg-gradient-to-r from-amber-50/70 via-slate-50 to-amber-50/50 px-6 py-3 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Users className="w-4 h-4 text-amber-700" />
                <span>Filter by User / Cashier:</span>
              </div>

              {/* User Selector Dropdown for convenience */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Quick Select:</span>
                <select
                  value={selectedUserFilter}
                  onChange={(e) => setSelectedUserFilter(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs"
                >
                  <option value="all">🌟 All Bills (Everyone: {bills.length} bills)</option>
                  {availableCashiers.map((c) => {
                    const stats = userStats[c.username] || { count: 0, total: 0 };
                    return (
                      <option key={c.username} value={c.username}>
                        👤 {c.name || c.username} (@{c.username}) — {stats.count} bills ({formatCurrency(stats.total)})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Interactive User Pills Bar */}
            <div className="flex items-center gap-2 mt-2.5 overflow-x-auto pb-1 text-xs">
              {/* All Bills Pill */}
              <button
                type="button"
                onClick={() => setSelectedUserFilter('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs ${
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

              {/* Individual User Pills (user1, user2, admin, etc.) */}
              {availableCashiers.map((c) => {
                const isSelected = selectedUserFilter.toLowerCase() === c.username.toLowerCase();
                const stats = userStats[c.username] || { count: 0, total: 0 };
                const isAdminRole = c.role === 'admin' || c.username === 'admin';

                return (
                  <button
                    key={c.username}
                    type="button"
                    onClick={() => setSelectedUserFilter(c.username)}
                    className={`px-3 py-1.5 rounded-xl font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/30'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isAdminRole ? (
                      <Shield className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-400' : 'text-amber-600'}`} />
                    ) : (
                      <UserCheck className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`} />
                    )}
                    <span>{c.name || c.username}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? 'bg-slate-700 text-amber-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {stats.count} bills • {formatCurrency(stats.total)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Non-Admin User Banner */
          <div className="bg-emerald-50 px-6 py-2 border-b border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-medium">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>
                Cashier Account: <strong>{currentUser?.name || currentUser?.username}</strong> (@{currentUser?.username}). Showing bills added by you.
              </span>
            </div>
            <div className="font-semibold text-emerald-800">
              Your Shift: {currentViewStats.totalBills} bills • {formatCurrency(currentViewStats.totalRevenue)}
            </div>
          </div>
        )}

        {/* Filter Tabs, Search Bar & Revenue Summary */}
        <div className="px-6 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Status ({currentViewStats.totalBills})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'saved'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'text-amber-800 hover:text-amber-950'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Print ({currentViewStats.saved})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('printed')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'printed'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-emerald-800 hover:text-emerald-950'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Printed ({currentViewStats.printed})</span>
            </button>
          </div>

          {/* Quick Summary Pill & Search Box */}
          <div className="flex items-center gap-3 flex-1 justify-end max-w-xl">
            {/* Total Revenue Pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <span className="text-slate-400 font-medium">Total:</span>
              <span className="font-bold text-slate-900 font-mono">
                {formatCurrency(currentViewStats.totalRevenue)}
              </span>
            </div>

            {/* Search Box */}
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Bill #, Customer, Cashier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* Batch Action Toolbar */}
        {selectedIds.length > 0 && (
          <div className="bg-amber-50 px-6 py-2.5 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs animate-in slide-in-from-top-1">
            <div className="flex items-center gap-2 text-amber-900 font-semibold">
              <Layers className="w-4 h-4 text-amber-700" />
              <span>{selectedIds.length} bills selected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerBatchPrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Batch Print Selected ({selectedIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}

        {/* Bills Table Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-600" />
              <span>Loading bills from cloud database...</span>
            </div>
          ) : filteredBills.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-white rounded-2xl border border-dashed border-slate-300">
              <ReceiptIcon className="w-12 h-12 text-slate-300 mb-2" />
              <h3 className="text-sm font-semibold text-slate-700">No Bills Found</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                {selectedUserFilter !== 'all'
                  ? `No bills found for user "${selectedUserFilter}". Try selecting "All Bills" or adding a bill as this user.`
                  : searchQuery
                  ? `No bills matched "${searchQuery}". Try clearing search.`
                  : activeTab === 'saved'
                  ? 'No unprinted bills in queue. Create a new bill and click "Save Bill".'
                  : 'No bills recorded yet. Create and save a bill on the POS to see it here.'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3 w-10 text-center">
                        <button
                          type="button"
                          onClick={handleSelectAll}
                          className="text-slate-600 hover:text-slate-900 cursor-pointer"
                          title="Select all displayed bills"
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
                      <th className="py-3 px-3">Created By (Cashier)</th>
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
                      const billCashier = bill.cashier || 'admin';

                      return (
                        <tr
                          key={bill.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSelected ? 'bg-amber-50/60' : ''
                          }`}
                        >
                          {/* Selection Checkbox */}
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

                          {/* Bill No */}
                          <td className="py-2.5 px-3 font-bold text-slate-900 font-mono">
                            #{bill.bill_no || bill.billNo}
                          </td>

                          {/* Date & Time */}
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                            <div>{bill.date}</div>
                            <div className="text-[10px] text-slate-400">{bill.time}</div>
                          </td>

                          {/* Created By (Cashier) Badge */}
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

                          {/* Customer / Table */}
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-800">
                              {bill.customer_name || bill.customerName || 'Walk-in'}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {bill.order_type || 'Dine In'} • T-{bill.table_no || '1'}
                            </div>
                          </td>

                          {/* Items Preview */}
                          <td className="py-2.5 px-3 max-w-[180px] truncate" title={itemsPreview}>
                            <span className="font-semibold text-slate-700">{itemCount} items: </span>
                            <span className="text-slate-500">{itemsPreview}</span>
                          </td>

                          {/* Payment Mode */}
                          <td className="py-2.5 px-3 font-medium text-slate-600">
                            {bill.payment_mode || 'Cash'}
                          </td>

                          {/* Grand Total */}
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono whitespace-nowrap">
                            {formatCurrency(bill.grand_total || bill.grandTotal)}
                          </td>

                          {/* Status Badge */}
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

                          {/* Actions */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Open in POS */}
                              <button
                                type="button"
                                onClick={() => onLoadBill(bill)}
                                className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Open in Cashier Form"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>

                              {/* Print Single Receipt */}
                              <button
                                type="button"
                                onClick={() => onPrintSingleBill(bill)}
                                className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title="Print Receipt"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete */}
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
                                  title="Delete Bill"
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
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            Showing <span className="font-semibold text-slate-800">{filteredBills.length}</span> bills
            {selectedUserFilter !== 'all' && (
              <span> for cashier <strong>{selectedUserFilter}</strong></span>
            )}
            {' '}(Total Revenue: <strong className="text-slate-900 font-mono">{formatCurrency(currentViewStats.totalRevenue)}</strong>)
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
