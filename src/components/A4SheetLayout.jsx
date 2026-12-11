import React, { useEffect, useMemo, useRef, useState } from 'react';
import Receipt from './Receipt';
import {
  A4_CONFIG,
  getA4BillKey,
  normalizeBillForReceipt,
  packBillsIntoA4Pages,
} from '../utils/a4Layout';

const DEFAULT_PX_PER_MM = 96 / 25.4;

/**
 * Renders packed A4 pages (2 x 80mm strips per sheet with dashed cut borders)
 * for both screen preview (proportionally scaled) and native browser print.
 */
export default function A4SheetLayout({
  bills = [],
  mode = 'print', // 'print' | 'preview'
  onLayoutChange,
}) {
  const probeRef = useRef(null);
  const previewContainerRef = useRef(null);

  const [measuredHeightsMm, setMeasuredHeightsMm] = useState({});
  const [pxPerMm, setPxPerMm] = useState(DEFAULT_PX_PER_MM);
  const [previewWidthPx, setPreviewWidthPx] = useState(560);

  const keyedBills = useMemo(() => {
    if (!Array.isArray(bills)) return [];
    return bills.map((rawBill, index) => ({
      key: getA4BillKey(rawBill, index),
      bill: normalizeBillForReceipt(rawBill),
      rawBill,
    }));
  }, [bills]);

  // Measure actual rendered heights in mm via an off-screen 80mm probe
  useEffect(() => {
    const probeEl = probeRef.current;
    if (!probeEl || keyedBills.length === 0) return undefined;

    const measure = () => {
      const rulerEl = probeEl.querySelector('[data-a4-ruler]');
      const rulerHeightPx = rulerEl ? rulerEl.getBoundingClientRect().height : 0;
      const nextPxPerMm = rulerHeightPx > 0 ? rulerHeightPx / 100 : DEFAULT_PX_PER_MM;

      const nextHeights = {};
      const cellEls = probeEl.querySelectorAll('[data-a4-key]');
      cellEls.forEach((cellEl) => {
        const key = cellEl.getAttribute('data-a4-key');
        if (!key) return;
        const heightPx = cellEl.getBoundingClientRect().height;
        if (heightPx > 0) {
          // Round up slightly (+1mm buffer) so real print never clips a border
          nextHeights[key] = Math.ceil((heightPx / nextPxPerMm) * 10) / 10 + 1;
        }
      });

      setPxPerMm((prev) => (Math.abs(prev - nextPxPerMm) > 0.05 ? nextPxPerMm : prev));
      setMeasuredHeightsMm((prev) => {
        const nextKeys = Object.keys(nextHeights);
        const prevKeys = Object.keys(prev);
        let changed = nextKeys.length !== prevKeys.length;
        if (!changed) {
          for (const k of nextKeys) {
            if (prev[k] === undefined || Math.abs(prev[k] - nextHeights[k]) > 0.5) {
              changed = true;
              break;
            }
          }
        }
        return changed ? nextHeights : prev;
      });
    };

    const rafId = window.requestAnimationFrame(measure);
    let observer = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measure();
      });
      observer.observe(probeEl);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, [keyedBills]);

  // Track available preview container width for responsive scaling
  useEffect(() => {
    if (mode !== 'preview') return undefined;
    const containerEl = previewContainerRef.current;
    if (!containerEl) return undefined;

    const updateWidth = () => {
      const rect = containerEl.getBoundingClientRect();
      if (rect.width > 0) {
        setPreviewWidthPx((prev) => (Math.abs(prev - rect.width) > 2 ? rect.width : prev));
      }
    };

    const rafId = window.requestAnimationFrame(updateWidth);
    let observer = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        updateWidth();
      });
      observer.observe(containerEl);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, [mode]);

  const pages = useMemo(() => {
    const billsForPacking = keyedBills.map((item) => ({
      ...item.rawBill,
      _a4Key: item.key,
    }));
    return packBillsIntoA4Pages(billsForPacking, measuredHeightsMm, A4_CONFIG);
  }, [keyedBills, measuredHeightsMm]);

  useEffect(() => {
    if (typeof onLayoutChange === 'function') {
      onLayoutChange({
        pageCount: pages.length,
        billCount: keyedBills.length,
      });
    }
  }, [onLayoutChange, pages.length, keyedBills.length]);

  if (keyedBills.length === 0) return null;

  const pageWidthPx = A4_CONFIG.pageWidthMm * pxPerMm;
  const pageHeightPx = A4_CONFIG.renderHeightMm * pxPerMm;
  const scale = mode === 'preview' ? Math.min(1, Math.max(0.25, previewWidthPx / pageWidthPx)) : 1;

  const renderPageContent = (page) => (
    <div className="a4-sheet-page">
      {page.columns.map((columnEntries, colIndex) => (
        <div key={`col-${page.pageNumber}-${colIndex}`} className="a4-strip-column">
          {columnEntries.map((entry) => (
            <div key={entry.key} className="a4-bill-cell">
              <Receipt billData={entry.bill} paperWidth="a4" isPrintOnly={true} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* Hidden off-screen 80mm calibration probe (never printed) */}
      <div
        ref={probeRef}
        className="no-print"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: `${A4_CONFIG.billWidthMm}mm`,
          visibility: 'hidden',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <div data-a4-ruler style={{ height: '100mm', width: '1px' }} />
        {keyedBills.map((entry) => (
          <div key={`probe-${entry.key}`} data-a4-key={entry.key} className="a4-bill-cell">
            <Receipt billData={entry.bill} paperWidth="a4" isPrintOnly={true} />
          </div>
        ))}
      </div>

      {mode === 'print' ? (
        <div className="print-only a4-print-container">
          {pages.map((page) => (
            <React.Fragment key={`print-page-${page.pageNumber}`}>
              {renderPageContent(page)}
            </React.Fragment>
          ))}
        </div>
      ) : (
        <div ref={previewContainerRef} className="w-full space-y-5">
          {pages.map((page) => (
            <div key={`preview-page-${page.pageNumber}`} className="flex flex-col items-center">
              <div className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5 px-1">
                <span>
                  Page {page.pageNumber} of {pages.length}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-mono text-[10px]">
                  {page.billCount} {page.billCount === 1 ? 'bill' : 'bills'} • 2 × 80mm strips
                </span>
              </div>
              <div
                className="bg-white shadow-md border border-slate-300 rounded-sm overflow-hidden"
                style={{
                  width: `${Math.round(pageWidthPx * scale)}px`,
                  height: `${Math.round(pageHeightPx * scale)}px`,
                }}
              >
                <div
                  style={{
                    width: `${pageWidthPx}px`,
                    height: `${pageHeightPx}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {renderPageContent(page)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
