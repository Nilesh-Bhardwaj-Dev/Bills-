import React, { useMemo, useState } from 'react';
import { X, Printer, Info, Minus, Plus, Layers } from 'lucide-react';
import Receipt from './Receipt';
import A4SheetLayout from './A4SheetLayout';

const QUICK_COPY_PRESETS = [1, 2, 4, 6];

export default function PrintPreviewModal({
  isOpen,
  onClose,
  billData,
  paperWidth,
  setPaperWidth,
  onPrint,
}) {
  const [copies, setCopies] = useState(1);
  const [a4Summary, setA4Summary] = useState({ pageCount: 1, billCount: 1 });

  const isA4 = paperWidth === 'a4';

  const a4Bills = useMemo(() => {
    if (!isA4 || !billData) return [];
    return Array.from({ length: copies }, (_, idx) => ({
      ...billData,
      _a4Key: `preview-copy-${idx}`,
    }));
  }, [isA4, billData, copies]);

  if (!isOpen) return null;

  const handleClose = () => {
    setCopies(1);
    onClose();
  };

  const handlePrintClick = () => {
    const printCopies = isA4 ? copies : 1;
    setCopies(1);
    onClose();
    setTimeout(() => {
      onPrint(printCopies);
    }, 150);
  };

  const formatInfoLabel =
    paperWidth === '80mm'
      ? '64mm print area'
      : paperWidth === '58mm'
        ? '~48mm print'
        : '2 × 80mm on A4';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className={`relative bg-white rounded-2xl shadow-2xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 ${
          isA4 ? 'max-w-2xl' : 'max-w-lg'
        }`}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Printer className="w-4 h-4 text-amber-600" />
              <span>{isA4 ? 'A4 Multi-Bill Sheet Preview' : 'Thermal Receipt Preview'}</span>
            </h3>
            <p className="text-xs text-slate-500">
              {isA4
                ? 'Packs 80mm receipts into 2 vertical strips on A4 with dashed cut guides'
                : 'Matches your attached Pretty Bakes & Cafe thermal receipt'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Paper Size Selector Banner */}
        <div className="px-5 py-2.5 bg-amber-50/60 border-b border-amber-200/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-amber-900">Paper Format:</span>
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
                80mm / 90mm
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
              <button
                type="button"
                onClick={() => setPaperWidth('a4')}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                  paperWidth === 'a4'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 (80mm)
              </button>
            </div>
          </div>
          <span className="text-[11px] text-amber-800 font-mono">{formatInfoLabel}</span>
        </div>

        {/* Copies Selector (A4 only) */}
        {isA4 && (
          <div className="px-5 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                <span>Copies on A4:</span>
              </span>
              <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-50">
                <button
                  type="button"
                  onClick={() => setCopies((prev) => Math.max(1, prev - 1))}
                  className="px-2 py-1 text-slate-600 hover:bg-slate-200 cursor-pointer"
                  aria-label="Decrease copies"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="px-2.5 py-1 font-mono font-bold text-slate-900 bg-white min-w-[28px] text-center">
                  {copies}
                </span>
                <button
                  type="button"
                  onClick={() => setCopies((prev) => Math.min(18, prev + 1))}
                  className="px-2 py-1 text-slate-600 hover:bg-slate-200 cursor-pointer"
                  aria-label="Increase copies"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                {QUICK_COPY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCopies(preset)}
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                      copies === preset
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {a4Summary.pageCount} {a4Summary.pageCount === 1 ? 'A4 sheet' : 'A4 sheets'}
            </span>
          </div>
        )}

        {/* Modal Body - Receipt / A4 Sheet display container */}
        <div className="p-5 sm:p-6 bg-slate-100 flex flex-col items-center max-h-[62vh] overflow-y-auto">
          {isA4 ? (
            <A4SheetLayout
              bills={a4Bills}
              mode="preview"
              onLayoutChange={setA4Summary}
            />
          ) : (
            <div className="thermal-paper">
              <Receipt billData={billData} paperWidth={paperWidth} />
            </div>
          )}

          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {isA4
                ? 'Set printer paper to A4 Portrait with 100% scale (no headers/footers).'
                : 'Browser headers, footers & margins are automatically removed.'}
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintClick}
            className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-200 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>
              {isA4
                ? `Print Now (${a4Summary.pageCount} ${a4Summary.pageCount === 1 ? 'Sheet' : 'Sheets'})`
                : 'Print Now'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
