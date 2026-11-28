import React from 'react';
import {
  Printer,
  PlusCircle,
  RotateCcw,
  Coffee,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function Header({
  paperWidth,
  setPaperWidth,
  onNewBill,
  onLoadReference,
  onPrint,
  itemCount,
}) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-white shadow-sm">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Pretty Bakes & Cafe
              </h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                POS Ready
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Rapid Restaurant Billing & Thermal Receipt Printing
            </p>
          </div>
        </div>

        {/* Paper Size Selector & Quick Actions */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Thermal Paper Width Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
            <span className="text-slate-500 px-2 select-none">Paper:</span>
            <button
              type="button"
              onClick={() => setPaperWidth('80mm')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                paperWidth === '80mm'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Standard 80mm (3-inch) Thermal Paper"
            >
              80mm (Standard)
            </button>
            <button
              type="button"
              onClick={() => setPaperWidth('58mm')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                paperWidth === '58mm'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Compact 58mm (2-inch) Thermal Paper"
            >
              58mm (Compact)
            </button>
          </div>

          {/* Reference Receipt Sample Loader */}
          <button
            type="button"
            onClick={onLoadReference}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
            title="Load exact Pretty Bakes & Cafe reference sample"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Load Sample Receipt</span>
          </button>

          {/* New Bill Button */}
          <button
            type="button"
            onClick={onNewBill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            title="Start a new blank bill"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Bill</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={onPrint}
            disabled={itemCount === 0}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer ${
              itemCount === 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 active:scale-95'
            }`}
            title={itemCount === 0 ? 'Add items to print' : 'Print Receipt (Ctrl+P)'}
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </header>
  );
}
