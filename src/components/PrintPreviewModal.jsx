import React from 'react';
import { X, Printer, ZoomIn, ZoomOut, Info } from 'lucide-react';
import Receipt from './Receipt';

export default function PrintPreviewModal({
  isOpen,
  onClose,
  billData,
  paperWidth,
  setPaperWidth,
  onPrint,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Printer className="w-4 h-4 text-amber-600" />
              <span>Thermal Receipt Preview</span>
            </h3>
            <p className="text-xs text-slate-500">
              Matches your attached Pretty Bakes & Cafe thermal receipt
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

        {/* Paper Size Selector Banner */}
        <div className="px-5 py-2.5 bg-amber-50/60 border-b border-amber-200/50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-amber-900">Printer Roll:</span>
            <div className="flex items-center bg-white p-0.5 rounded-md border border-amber-300">
              <button
                type="button"
                onClick={() => setPaperWidth('80mm')}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === '80mm'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm (Standard)
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('58mm')}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === '58mm'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                58mm (Compact)
              </button>
            </div>
          </div>
          <span className="text-[11px] text-amber-800 font-mono">
            {paperWidth === '80mm' ? '~72mm print' : '~48mm print'}
          </span>
        </div>

        {/* Modal Body - Receipt display container */}
        <div className="p-6 bg-slate-100 flex flex-col items-center justify-center max-h-[65vh] overflow-y-auto">
          {/* Simulated Thermal Paper */}
          <div className="thermal-paper">
            <Receipt billData={billData} paperWidth={paperWidth} />
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Browser headers, footers & margins are automatically removed.</span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => {
                onPrint();
              }, 150);
            }}
            className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-200 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
