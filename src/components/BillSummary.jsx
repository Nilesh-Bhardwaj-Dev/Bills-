import React from 'react';
import { Printer, Eye, RotateCcw, AlertTriangle, Save } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function BillSummary({
  totalQty,
  subtotal,
  grandTotal,
  itemCount,
  onPrint,
  onSave,
  onOpenPreview,
  onNewBill,
  isSaving = false,
}) {
  const hasItems = itemCount > 0;

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 pb-3 mb-4 border-b border-slate-100">
        Bill Summary & Actions
      </h2>

      {/* Numerical Breakdown */}
      <div className="space-y-2.5 text-xs pb-4 border-b border-slate-100">
        <div className="flex justify-between items-center text-slate-600">
          <span>Distinct Items:</span>
          <span className="font-semibold text-slate-900 font-mono">
            {itemCount}
          </span>
        </div>
        <div className="flex justify-between items-center text-slate-600">
          <span>Total Quantity:</span>
          <span className="font-bold text-slate-900 font-mono text-sm">
            {totalQty}
          </span>
        </div>
        <div className="flex justify-between items-center text-slate-600">
          <span>Sub Total:</span>
          <span className="font-bold text-slate-900 font-mono text-sm">
            {formatCurrency(subtotal)}
          </span>
        </div>
      </div>

      {/* Grand Total Box */}
      <div className="my-4 p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider block">
            Grand Total
          </span>
          <span className="text-[11px] text-amber-700/80">
            (No hidden or additional taxes)
          </span>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-amber-950 font-mono tracking-tight">
            {formatCurrency(grandTotal)}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5">
        {/* Save Bill (Print Later) Secondary Button */}
        <button
          type="button"
          onClick={onSave}
          disabled={!hasItems || isSaving}
          className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer ${
            hasItems
              ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 active:scale-[0.99]'
              : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
          }`}
          title={hasItems ? 'Save bill to cloud and print later (Ctrl+S)' : 'Add at least 1 item to save'}
        >
          <Save className="w-4 h-4 text-amber-700" />
          <span>{isSaving ? 'Saving to Cloud...' : 'Save Bill (Print Later)'}</span>
        </button>

        {/* Print Bill Primary Button */}
        <button
          type="button"
          onClick={onPrint}
          disabled={!hasItems}
          className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
            hasItems
              ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-emerald-200'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
          title={hasItems ? 'Print Thermal Receipt (Ctrl+P)' : 'Add at least 1 item to print'}
        >
          <Printer className="w-4 h-4" />
          <span>Print Bill (Receipt)</span>
        </button>

        {/* Print Preview & New Bill Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenPreview}
            disabled={!hasItems}
            className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              hasItems
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
            title="Inspect thermal layout preview"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <span>Thermal Preview</span>
          </button>

          <button
            type="button"
            onClick={onNewBill}
            className="py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Clear and generate new bill number"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>New Bill</span>
          </button>
        </div>
      </div>

      {!hasItems && (
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>Add at least one item before saving or printing receipt.</span>
        </div>
      )}
    </div>
  );
}
