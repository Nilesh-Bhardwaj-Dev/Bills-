import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import BillDetailsForm from './components/BillDetailsForm';
import ItemEntryForm from './components/ItemEntryForm';
import BillItemsTable from './components/BillItemsTable';
import BillSummary from './components/BillSummary';
import Receipt from './components/Receipt';
import PrintPreviewModal from './components/PrintPreviewModal';
import ConfirmModal from './components/ConfirmModal';
import { useBilling } from './hooks/useBilling';
import { Eye, Printer, AlertCircle, Sparkles } from 'lucide-react';

export default function App() {
  const {
    billData,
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
    refreshDateTime,
  } = useBilling();

  // Modals state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [confirmModalConfig, setConfirmModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    confirmVariant: 'danger',
    onConfirm: () => {},
  });

  // Close confirm modal helper
  const closeConfirmModal = () => {
    setConfirmModalConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Handler for New Bill with confirmation if bill has items
  const handleNewBillClick = () => {
    if (items.length > 0) {
      setConfirmModalConfig({
        isOpen: true,
        title: 'Start New Bill?',
        message: 'Starting a new bill will clear the active items and generate a new bill number. Are you sure you want to proceed?',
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
  };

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

  // Handler for Print
  const handlePrint = useCallback(() => {
    if (items.length === 0) {
      setError('Cannot print an empty bill. Please add at least one item.');
      return;
    }
    setError('');

    // Trigger browser native print
    window.print();

    // After printing dialog closes, ask cashier if they want to start a new bill
    // Using setTimeout so it appears cleanly after print dialog finishes
    setTimeout(() => {
      setConfirmModalConfig({
        isOpen: true,
        title: 'Bill Printed Successfully',
        message: 'The receipt was sent to the printer. Would you like to start a fresh new bill for the next customer?',
        confirmText: 'Start New Bill',
        cancelText: 'Keep This Bill',
        confirmVariant: 'success',
        onConfirm: () => {
          startNewBill();
          closeConfirmModal();
        },
      });
    }, 400);
  }, [items.length, setError, startNewBill]);

  // Keyboard shortcut listener: Ctrl+P / Cmd+P to print, Ctrl+N / Alt+N for new bill
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      }
      if ((e.altKey && e.key.toLowerCase() === 'n') || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        handleNewBillClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrint]);

  return (
    <>
      {/* Dynamic @page media style based on selected thermal paper width */}
      <style>{`
        @media print {
          @page {
            size: ${paperWidth === '58mm' ? '58mm auto' : '80mm auto'};
            margin: 0mm !important;
          }
        }
      `}</style>

      {/* Screen Interface (Hidden when printing) */}
      <div className="no-print min-h-screen bg-slate-100 flex flex-col text-slate-800">
        <Header
          paperWidth={paperWidth}
          setPaperWidth={setPaperWidth}
          onNewBill={handleNewBillClick}
          onLoadReference={loadReferenceBill}
          onPrint={handlePrint}
          itemCount={items.length}
        />

        {/* Global Error Banner if any */}
        {error && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 w-full">
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                className="text-rose-600 font-bold hover:text-rose-800 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Dashboard Layout */}
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Section (5 cols): Bill Details + Add Items Form */}
            <div className="lg:col-span-5 space-y-6">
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
                onRefreshDateTime={refreshDateTime}
              />

              <ItemEntryForm
                onAddItem={addItem}
                error={error}
                setError={setError}
              />
            </div>

            {/* Right Section (7 cols): Items Table, Summary, and Live Thermal Preview */}
            <div className="lg:col-span-7 space-y-6">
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
                {/* Summary Card (7 cols on md) */}
                <div className="md:col-span-6 space-y-4">
                  <BillSummary
                    totalQty={totalQty}
                    subtotal={subtotal}
                    grandTotal={grandTotal}
                    itemCount={items.length}
                    onPrint={handlePrint}
                    onOpenPreview={() => setIsPreviewOpen(true)}
                    onNewBill={handleNewBillClick}
                  />

                  {/* Hotkeys card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500 space-y-1">
                    <div className="font-semibold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                      Cashier Shortcuts
                    </div>
                    <div className="flex justify-between">
                      <span>Print Receipt:</span>
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-700">
                        Ctrl + P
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
                    Simulating {paperWidth} thermal roll
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-slate-700">Pretty Bakes & Cafe</span> — Pure Client-side Billing
            </div>
            <div className="flex items-center gap-3">
              <span>80mm & 58mm Thermal Support</span>
              <span>•</span>
              <span>Fast Native Printing</span>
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

      {/* Dedicated Print Only Container (Visible strictly during window.print()) */}
      <div className="print-only">
        <Receipt
          billData={billData}
          paperWidth={paperWidth}
          isPrintOnly={true}
        />
      </div>
    </>
  );
}
