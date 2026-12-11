import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Header from './components/Header';
import BillDetailsForm from './components/BillDetailsForm';
import ItemEntryForm from './components/ItemEntryForm';
import BillItemsTable from './components/BillItemsTable';
import BillSummary from './components/BillSummary';
import Receipt from './components/Receipt';
import PrintPreviewModal from './components/PrintPreviewModal';
import ConfirmModal from './components/ConfirmModal';
import BillsHistoryModal from './components/BillsHistoryModal';
import BatchReceiptPrint from './components/BatchReceiptPrint';
import A4SheetLayout from './components/A4SheetLayout';
import A4BatchPreviewModal from './components/A4BatchPreviewModal';
import DateBillsPopupModal from './components/DateBillsPopupModal';
import LoginModal from './components/LoginModal';
import UserManagementModal from './components/UserManagementModal';
import { useAuth } from './context/AuthContext';
import { useBilling } from './hooks/useBilling';
import { DEFAULT_CASHIER } from './utils/constants';
import {
  saveBillToCloud,
  updateBillStatusInCloud,
  fetchBillsFromCloud,
  checkDuplicateBillNumber,
  fetchNextAvailableBillNumberFromCloud,
} from './lib/supabase';
import { Eye, AlertCircle, CheckCircle2, Save, Printer, ShoppingCart, FileText } from 'lucide-react';
import { formatCurrency } from './utils/formatters';

export default function App() {
  const { isAuthenticated, currentUser } = useAuth();

  if (!isAuthenticated) {
    return <LoginModal />;
  }

  const userKey = (currentUser?.username || DEFAULT_CASHIER).trim().toLowerCase();
  return <BillingWorkspace key={userKey} />;
}

function BillingWorkspace() {
  const { currentUser, isAdmin } = useAuth();
  const currentUsername = (currentUser?.username || DEFAULT_CASHIER).trim().toLowerCase();

  const {
    billData,
    setBillId,
    billNo,
    setBillNo,
    duplicateBill,
    suggestedNextBillNo,
    isCheckingBillNo,
    applyNextAvailableBillNo,
    reportDuplicateBill,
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
    cashier,
    setCashier,
    paperWidth,
    setPaperWidth,
    items,
    totalQty,
    subtotal,
    grandTotal,
    error,
    setError,
    addItem,
    updateItem,
    changeQuantity,
    removeItem,
    clearItems,
    startNewBill,
    loadReferenceBill,
    loadExistingBill,
    refreshDateTime,
  } = useBilling(currentUsername);

  // Modals state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isUsersOpen, setIsUsersOpen] = useState(false);
  const [isDateBillsOpen, setIsDateBillsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mobileTab, setMobileTab] = useState('all'); // 'all' | 'entry' | 'items'
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);
  const [savedBillsCount, setSavedBillsCount] = useState(0);
  const [batchBillsToPrint, setBatchBillsToPrint] = useState([]);
  const [a4BatchPreviewBills, setA4BatchPreviewBills] = useState([]);
  const [singlePrintCopies, setSinglePrintCopies] = useState(1);
  const [toastNotification, setToastNotification] = useState(null);

  const [confirmModalConfig, setConfirmModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    confirmVariant: 'danger',
    onConfirm: () => {},
  });

  // Helper to trigger toast
  const showToast = (message, type = 'success') => {
    setToastNotification({ message, type });
    setTimeout(() => {
      setToastNotification(null);
    }, 4000);
  };

  // Close confirm modal helper
  const closeConfirmModal = () => {
    setConfirmModalConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Keep count of pending unprinted bills for the badge (scoped for cashiers, global for admins)
  const refreshUnprintedCount = useCallback(async () => {
    try {
      const data = await fetchBillsFromCloud({
        status: 'saved',
        cashier: isAdmin ? 'all' : currentUsername,
      });
      if (Array.isArray(data)) {
        setSavedBillsCount(data.length);
      }
    } catch (err) {
      console.warn('Error refreshing unprinted bills count:', err);
    }
  }, [isAdmin, currentUsername]);

  useEffect(() => {
    refreshUnprintedCount();
  }, [refreshUnprintedCount, historyRefreshTrigger]);

  // Verify bill number is non-empty and not duplicated globally before saving/printing
  const verifyBillNumberBeforeCommit = useCallback(async () => {
    const trimmed = String(billNo || '').trim();
    if (!trimmed) {
      setError('Bill number cannot be empty.');
      return false;
    }

    try {
      const dupCheck = await checkDuplicateBillNumber(trimmed, billData.id || null);
      if (dupCheck.isDuplicate) {
        const nextNo = await fetchNextAvailableBillNumberFromCloud();
        reportDuplicateBill(dupCheck.existingBill, nextNo);
        const existing = dupCheck.existingBill || {};
        setError(
          `Bill #${trimmed} already exists (${existing.date || '-'} • ${formatCurrency(
            existing.grand_total ?? existing.grandTotal ?? 0
          )} • by ${existing.cashier || 'biller'}). Please use an unused bill number.`
        );
        return false;
      }
    } catch (err) {
      console.warn('Could not run pre-commit duplicate bill check:', err);
    }

    return true;
  }, [billNo, billData.id, reportDuplicateBill, setError]);

  // Handler: Save Bill (Print Later)
  const handleSaveBill = useCallback(async () => {
    if (items.length === 0) {
      setError('Cannot save an empty bill. Please add at least one item.');
      return;
    }
    setError('');
    setIsSaving(true);

    try {
      const canSave = await verifyBillNumberBeforeCommit();
      if (!canSave) return;

      const resolvedCashier = isAdmin
        ? (billData.cashier || currentUsername).trim().toLowerCase()
        : currentUsername;
      const billToSave = { ...billData, cashier: resolvedCashier };

      const res = await saveBillToCloud(billToSave, 'saved');
      if (res && res.isDuplicate) {
        const nextNo = await fetchNextAvailableBillNumberFromCloud();
        reportDuplicateBill(res.existingBill, nextNo);
        setError(res.error || `Bill #${billToSave.billNo} already exists.`);
        return;
      }

      if (res && res.bill) {
        if (res.bill.id) {
          setBillId(res.bill.id);
        }
        setHistoryRefreshTrigger((prev) => prev + 1);
        showToast(`Bill #${billToSave.billNo} saved to cloud! You can print it later from Bills History.`);

        // Ask if cashier wants to start fresh new bill for next customer
        setConfirmModalConfig({
          isOpen: true,
          title: `Bill #${billToSave.billNo} Saved`,
          message: 'This bill has been saved to the cloud archive. Would you like to start a fresh bill for the next customer?',
          confirmText: 'Start Next Bill',
          cancelText: 'Keep Current Bill',
          confirmVariant: 'success',
          onConfirm: () => {
            startNewBill();
            closeConfirmModal();
          },
        });
      }
    } catch (err) {
      setError(`Failed to save bill: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }, [
    billData,
    items.length,
    isAdmin,
    currentUsername,
    verifyBillNumberBeforeCommit,
    reportDuplicateBill,
    setError,
    setBillId,
    startNewBill,
  ]);

  // Handler: Print Bill (Immediately saves to DB with status='printed' and prints receipt)
  const handlePrint = useCallback(async (copiesArg = 1) => {
    if (items.length === 0) {
      setError('Cannot print an empty bill. Please add at least one item.');
      return;
    }
    setError('');

    const canPrint = await verifyBillNumberBeforeCommit();
    if (!canPrint) return;

    // Guard against SyntheticEvent when wired directly to onClick={handlePrint}
    const safeCopies =
      typeof copiesArg === 'number' && Number.isFinite(copiesArg) && copiesArg > 0
        ? Math.min(18, Math.floor(copiesArg))
        : 1;
    const effectiveCopies = paperWidth === 'a4' ? safeCopies : 1;
    setSinglePrintCopies(effectiveCopies);

    const resolvedCashier = isAdmin
      ? (billData.cashier || currentUsername).trim().toLowerCase()
      : currentUsername;
    const billToSave = { ...billData, cashier: resolvedCashier };

    // Save as printed in Supabase
    try {
      const res = await saveBillToCloud(billToSave, 'printed');
      if (res && res.isDuplicate) {
        const nextNo = await fetchNextAvailableBillNumberFromCloud();
        reportDuplicateBill(res.existingBill, nextNo);
        setSinglePrintCopies(1);
        setError(res.error || `Bill #${billToSave.billNo} already exists.`);
        return;
      }
      if (res && res.bill && res.bill.id) {
        setBillId(res.bill.id);
      }
      setHistoryRefreshTrigger((prev) => prev + 1);
    } catch (err) {
      console.warn('Could not update print status before printing:', err);
    }

    const triggerPrintAndPrompt = () => {
      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        window.removeEventListener('afterprint', cleanup);
        setSinglePrintCopies(1);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();

      // Fallback cleanup + prompt after printing dialog closes
      setTimeout(() => {
        cleanup();
        setConfirmModalConfig({
          isOpen: true,
          title: 'Bill Printed & Cloud Archived',
          message: 'The receipt was sent to the printer and recorded as Printed in your database. Would you like to start a fresh new bill for the next customer?',
          confirmText: 'Start New Bill',
          cancelText: 'Keep This Bill',
          confirmVariant: 'success',
          onConfirm: () => {
            startNewBill();
            closeConfirmModal();
          },
        });
      }, 400);
    };

    // Give A4 DOM probe a moment to measure & pack when printing A4 copies
    if (paperWidth === 'a4') {
      setTimeout(triggerPrintAndPrompt, 220);
    } else {
      triggerPrintAndPrompt();
    }
  }, [
    billData,
    items.length,
    isAdmin,
    currentUsername,
    paperWidth,
    verifyBillNumberBeforeCommit,
    reportDuplicateBill,
    setError,
    setBillId,
    startNewBill,
  ]);

  // Execute batch print (used directly for thermal or after A4 preview confirmation)
  const executeBatchPrint = useCallback(async (selectedBills) => {
    if (!selectedBills || selectedBills.length === 0) return;

    setIsHistoryOpen(false);
    setA4BatchPreviewBills([]);
    setBatchBillsToPrint(selectedBills);

    // Wait a tick for BatchReceiptPrint / A4SheetLayout probe to mount & measure in the DOM
    setTimeout(async () => {
      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        window.removeEventListener('afterprint', cleanup);
        setBatchBillsToPrint([]);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();

      // Mark all batch-printed bills as printed in cloud
      for (const bill of selectedBills) {
        if (bill.id) {
          await updateBillStatusInCloud(bill.id, 'printed');
        }
      }

      cleanup();
      setHistoryRefreshTrigger((prev) => prev + 1);
      showToast(`Batch printed ${selectedBills.length} bills successfully!`);
    }, 350);
  }, []);

  // Handler: Batch Print Selected Bills from History
  const handleBatchPrint = useCallback(async (selectedBills) => {
    if (!selectedBills || selectedBills.length === 0) return;

    if (paperWidth === 'a4') {
      setIsHistoryOpen(false);
      setA4BatchPreviewBills(selectedBills);
      return;
    }

    await executeBatchPrint(selectedBills);
  }, [paperWidth, executeBatchPrint]);

  // Handler: Print single bill from history
  const handlePrintSingleBillFromHistory = useCallback(async (bill) => {
    setIsHistoryOpen(false);
    loadExistingBill(bill);

    // Update status to printed
    if (bill.id) {
      await updateBillStatusInCloud(bill.id, 'printed');
    }
    setHistoryRefreshTrigger((prev) => prev + 1);

    setTimeout(() => {
      window.print();
    }, 300);
  }, [loadExistingBill]);

  // Handler: New Bill with confirmation if active bill has unsaved items
  const handleNewBillClick = useCallback(() => {
    if (items.length > 0) {
      setConfirmModalConfig({
        isOpen: true,
        title: 'Start New Bill?',
        message: 'Starting a new bill will clear the active items and generate the next bill number. Any unsaved items will be discarded. Are you sure?',
        confirmText: 'Yes, Start New Bill',
        cancelText: 'Keep Current Bill',
        confirmVariant: 'danger',
        onConfirm: () => {
          startNewBill();
          closeConfirmModal();
        },
      });
    } else {
      startNewBill();
    }
  }, [items.length, startNewBill]);

  // Handler for Clear All Items
  const handleClearItemsClick = () => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Clear All Items?',
      message: 'Are you sure you want to remove all items from this bill?',
      confirmText: 'Clear Items',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: () => {
        clearItems();
        closeConfirmModal();
      },
    });
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Print: Ctrl+P / Cmd+P
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      }
      // Save: Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveBill();
      }
      // History: Ctrl+H / Cmd+H
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsHistoryOpen((prev) => !prev);
      }
      // New Bill: Alt+N or Ctrl+K
      if ((e.altKey && e.key.toLowerCase() === 'n') || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        handleNewBillClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrint, handleSaveBill, handleNewBillClick]);

  const isBatchPrintingActive = batchBillsToPrint.length > 0;

  const singlePrintBills = useMemo(() => {
    const count = paperWidth === 'a4' ? singlePrintCopies : 1;
    return Array.from({ length: count }, (_, idx) => ({
      ...billData,
      _a4Key: `single-print-${idx}`,
    }));
  }, [billData, paperWidth, singlePrintCopies]);

  return (
    <>
      {/* Dynamic @page media style based on selected paper format */}
      <style>{`
        @media print {
          @page {
            size: ${paperWidth === 'a4' ? 'A4 portrait' : paperWidth === '58mm' ? '58mm auto' : '80mm auto'};
            margin: 0mm !important;
          }
        }
      `}</style>

      {/* Screen Interface (Hidden during printing) */}
      <div className="no-print min-h-screen bg-slate-100 flex flex-col text-slate-800">
        <Header
          paperWidth={paperWidth}
          setPaperWidth={setPaperWidth}
          onNewBill={handleNewBillClick}
          onLoadReference={loadReferenceBill}
          onPrint={handlePrint}
          onSaveBill={handleSaveBill}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenUsers={() => setIsUsersOpen(true)}
          itemCount={items.length}
          savedBillsCount={savedBillsCount}
        />

        {/* Global Toast Notification */}
        {toastNotification && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3 w-full animate-in fade-in slide-in-from-top-2">
            <div className={`p-3 rounded-xl flex items-center justify-between text-xs shadow-sm border ${
              toastNotification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{toastNotification.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastNotification(null)}
                className="text-xs font-bold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3 w-full">
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
              <div className="flex items-center gap-2">
                {duplicateBill && (
                  <button
                    type="button"
                    onClick={applyNextAvailableBillNo}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer transition-colors"
                  >
                    {suggestedNextBillNo ? `Use #${suggestedNextBillNo}` : 'Use Next Available'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="text-rose-600 font-bold hover:text-rose-800 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Dashboard Layout */}
        <main className="flex-1 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-5 w-full pb-28 lg:pb-8">
          {/* Mobile Quick Tab Switcher (Chrome Mobile) */}
          <div className="lg:hidden flex items-center p-1 bg-white rounded-xl border border-slate-200 mb-3 shadow-2xs text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMobileTab('all')}
              className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                mobileTab === 'all'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('entry')}
              className={`flex-1 py-1.5 rounded-lg text-center transition-all flex items-center justify-center gap-1 cursor-pointer ${
                mobileTab === 'entry'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>1. Enter Items</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('items')}
              className={`flex-1 py-1.5 rounded-lg text-center transition-all flex items-center justify-center gap-1 cursor-pointer ${
                mobileTab === 'items'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>2. Active Bill ({items.length})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
            {/* Left Section (5 cols): Bill Details + Add Items Form */}
            <div className={`lg:col-span-5 space-y-4 sm:space-y-6 ${mobileTab === 'items' ? 'hidden lg:block' : 'block'}`}>
              <BillDetailsForm
                billNo={billNo}
                setBillNo={setBillNo}
                date={date}
                setDate={setDate}
                time={time}
                setTime={setTime}
                customerName={customerName}
                setCustomerName={setCustomerName}
                orderType={orderType}
                setOrderType={setOrderType}
                tableNo={tableNo}
                setTableNo={setTableNo}
                paymentMode={paymentMode}
                setPaymentMode={setPaymentMode}
                cashier={cashier}
                setCashier={setCashier}
                isAdmin={isAdmin}
                onRefreshDateTime={refreshDateTime}
                duplicateBill={duplicateBill}
                suggestedNextBillNo={suggestedNextBillNo}
                isCheckingBillNo={isCheckingBillNo}
                onUseNextBillNo={applyNextAvailableBillNo}
                onOpenDateBills={() => setIsDateBillsOpen(true)}
              />

              <ItemEntryForm
                onAddItem={addItem}
                error={error}
                setError={setError}
              />
            </div>

            {/* Right Section (7 cols): Items Table, Summary, and Live Thermal Preview */}
            <div className={`lg:col-span-7 space-y-4 sm:space-y-6 ${mobileTab === 'entry' ? 'hidden lg:block' : 'block'}`}>
              {/* Bill Items Table */}
              <BillItemsTable
                items={items}
                onUpdateItem={updateItem}
                onChangeQuantity={changeQuantity}
                onRemoveItem={removeItem}
                onClearAll={handleClearItemsClick}
              />

              {/* Grid with Bill Summary and Live Thermal Receipt Preview */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Summary Card (6 cols on md) */}
                <div className="md:col-span-6 space-y-4">
                  <BillSummary
                    totalQty={totalQty}
                    subtotal={subtotal}
                    grandTotal={grandTotal}
                    itemCount={items.length}
                    onPrint={handlePrint}
                    onSave={handleSaveBill}
                    onOpenPreview={() => setIsPreviewOpen(true)}
                    onNewBill={handleNewBillClick}
                    isSaving={isSaving}
                  />

                  {/* Cashier Shortcuts Card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500 space-y-1">
                    <div className="font-semibold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                      Cashier Shortcuts
                    </div>
                    <div className="flex justify-between">
                      <span>Save (Print Later):</span>
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-700">
                        Ctrl + S
                      </kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>Print Receipt:</span>
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-700">
                        Ctrl + P
                      </kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>Bills History:</span>
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-700">
                        Ctrl + H
                      </kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>New Bill:</span>
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-700">
                        Alt + N
                      </kbd>
                    </div>
                  </div>
                </div>

                {/* Live Thermal Receipt Preview Card (6 cols on md) */}
                <div className="md:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between pb-2 mb-3 border-b border-slate-200 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700">
                      <Eye className="w-3.5 h-3.5 text-amber-600" />
                      <span>Live Thermal Preview</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPreviewOpen(true)}
                      className="text-[11px] font-semibold text-amber-600 hover:text-amber-800 cursor-pointer"
                    >
                      Enlarge
                    </button>
                  </div>

                  {/* Receipt in thermal paper wrapper */}
                  <div className="thermal-paper max-h-[500px] overflow-y-auto">
                    <Receipt
                      billData={billData}
                      paperWidth={paperWidth}
                    />
                  </div>

                  <div className="mt-3 text-[10px] text-slate-400 text-center">
                    {paperWidth === 'a4'
                      ? '80mm bill preview (packs 2 across on A4)'
                      : `Simulating ${paperWidth} thermal roll`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Floating Mobile Sticky Bottom Bar (Active on Chrome mobile when bill has items) */}
        {items.length > 0 && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3.5 py-2 shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-2">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-500 font-medium">
                {totalQty} {totalQty === 1 ? 'item' : 'items'} • Table {tableNo}
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 font-mono tracking-tight leading-tight">
                {formatCurrency(grandTotal)}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleSaveBill}
                disabled={isSaving}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 flex items-center gap-1 cursor-pointer active:scale-95"
              >
                <Save className="w-3.5 h-3.5 text-amber-700" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>Print Bill</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-slate-700">Pretty Bakes & Cafe</span> — Cloud Connected Billing
            </div>
            <div className="flex items-center gap-3">
              <span>PostgreSQL Cloud DB</span>
              <span>•</span>
              <span>80mm, 58mm & A4 Multi-Bill Support</span>
              <span>•</span>
              <span>Save & Batch Print</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Fullscreen Thermal Print Preview Modal */}
      <PrintPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        billData={billData}
        paperWidth={paperWidth}
        setPaperWidth={setPaperWidth}
        onPrint={handlePrint}
      />

      {/* Bills History & Archive Modal */}
      <BillsHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onLoadBill={(bill) => {
          loadExistingBill(bill);
          setIsHistoryOpen(false);
          showToast(`Loaded Bill #${bill.bill_no || bill.billNo} into cashier form.`);
        }}
        onPrintSingleBill={handlePrintSingleBillFromHistory}
        onBatchPrint={handleBatchPrint}
        refreshTrigger={historyRefreshTrigger}
        paperWidth={paperWidth}
        setPaperWidth={setPaperWidth}
      />

      {/* A4 Batch Preview Modal */}
      <A4BatchPreviewModal
        isOpen={a4BatchPreviewBills.length > 0}
        bills={a4BatchPreviewBills}
        paperWidth={paperWidth}
        setPaperWidth={setPaperWidth}
        onBackToHistory={() => {
          setA4BatchPreviewBills([]);
          setIsHistoryOpen(true);
        }}
        onClose={() => setA4BatchPreviewBills([])}
        onConfirmPrint={() => executeBatchPrint(a4BatchPreviewBills)}
      />

      {/* User Management Modal (Admin) */}
      <UserManagementModal
        isOpen={isUsersOpen}
        onClose={() => setIsUsersOpen(false)}
      />

      {/* Date Range Bills Reference Popup */}
      {isDateBillsOpen && (
        <DateBillsPopupModal
          key={date}
          selectedDate={date}
          onClose={() => setIsDateBillsOpen(false)}
          onUseNextBillNo={(nextNo) => {
            if (nextNo) {
              setBillNo(nextNo);
              setError('');
            } else {
              applyNextAvailableBillNo();
            }
            setIsDateBillsOpen(false);
          }}
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalConfig.isOpen}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
        confirmText={confirmModalConfig.confirmText}
        cancelText={confirmModalConfig.cancelText}
        confirmVariant={confirmModalConfig.confirmVariant}
        onConfirm={confirmModalConfig.onConfirm}
        onCancel={closeConfirmModal}
      />

      {/* Dedicated Print Only Container (Single Print) */}
      {!isBatchPrintingActive && (
        paperWidth === 'a4' ? (
          <A4SheetLayout
            bills={singlePrintBills}
            mode="print"
          />
        ) : (
          <div className="print-only">
            <Receipt
              billData={billData}
              paperWidth={paperWidth}
              isPrintOnly={true}
            />
          </div>
        )
      )}

      {/* Dedicated Batch Print Only Container (Multiple Consecutive Thermal Bills) */}
      {isBatchPrintingActive && (
        <BatchReceiptPrint
          bills={batchBillsToPrint}
          paperWidth={paperWidth}
        />
      )}
    </>
  );
}
