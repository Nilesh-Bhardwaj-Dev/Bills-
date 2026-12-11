import React, { useState } from 'react';
import { X, Printer, ArrowLeft, Info, Layers } from 'lucide-react';
import A4SheetLayout from './A4SheetLayout';

export default function A4BatchPreviewModal({
  isOpen,
  bills = [],
  paperWidth,
  setPaperWidth,
  onBackToHistory,
  onClose,
  onConfirmPrint,
}) {
  const [summary, setSummary] = useState({
    pageCount: 1,
    billCount: bills.length,
  });

  if (!isOpen || !bills || bills.length === 0) return null;

  const isA4 = paperWidth === 'a4';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate">
                {isA4 ? 'A4 Multi-Bill Print Preview' : 'Batch Thermal Print Preview'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isA4
                ? `${bills.length} bills packed into ${summary.pageCount} A4 ${
                    summary.pageCount === 1 ? 'sheet' : 'sheets'
                  } • 80mm width • 2 strips/page`
                : `${bills.length} bills queued for sequential ${paperWidth} thermal roll printing`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Paper Format Switcher Banner */}
        <div className="px-5 py-2.5 bg-amber-50/70 border-b border-amber-200/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-amber-900">Format:</span>
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-amber-300">
              <button
                type="button"
                onClick={() => setPaperWidth('80mm')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === '80mm'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('58mm')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === '58mm'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('a4')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === 'a4'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 (80mm)
              </button>
            </div>
          </div>

          {isA4 && (
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              {bills.length} bills → {summary.pageCount} A4 {summary.pageCount === 1 ? 'sheet' : 'sheets'}
            </span>
          )}
        </div>

        {/* Scrollable Sheet Preview Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 flex flex-col items-center">
          {isA4 ? (
            <A4SheetLayout
              bills={bills}
              mode="preview"
              onLayoutChange={setSummary}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center max-w-md my-auto shadow-xs">
              <Printer className="w-8 h-8 text-amber-600 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-900">
                Ready for {paperWidth} Thermal Roll
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {bills.length} selected bills will print sequentially on {paperWidth} paper (1 bill per receipt).
                Switch back to <strong>A4 (80mm)</strong> above to pack multiple bills onto A4 sheets.
              </p>
            </div>
          )}

          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {isA4
                ? 'Cut along the light dashed borders — 2 vertical 80mm strips per A4 page.'
                : 'Each selected bill will be marked as Printed after batch printing.'}
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToHistory}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to History</span>
          </button>

          <button
            type="button"
            onClick={onConfirmPrint}
            className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-200 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>
              {isA4
                ? `Print Now (${summary.pageCount} A4 ${summary.pageCount === 1 ? 'Sheet' : 'Sheets'})`
                : `Print ${bills.length} Bills`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
