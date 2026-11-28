import React from 'react';
import { AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'danger', // 'danger' | 'primary' | 'success'
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  let Icon = HelpCircle;
  let iconClass = 'text-amber-500 bg-amber-50';
  let confirmBtnClass = 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-200';

  if (confirmVariant === 'danger') {
    Icon = AlertCircle;
    iconClass = 'text-rose-600 bg-rose-50';
    confirmBtnClass = 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-200';
  } else if (confirmVariant === 'success') {
    Icon = CheckCircle;
    iconClass = 'text-emerald-600 bg-emerald-50';
    confirmBtnClass = 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconClass}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
          </div>
        </div>

        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          {message}
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer ${confirmBtnClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
