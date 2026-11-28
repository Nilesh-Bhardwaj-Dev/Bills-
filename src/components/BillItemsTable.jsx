import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  Minus,
  Edit2,
  Check,
  X,
  FileText,
} from 'lucide-react';
import { calculateItemAmount } from '../utils/calculations';

export default function BillItemsTable({
  items,
  onUpdateItem,
  onChangeQuantity,
  onRemoveItem,
  onClearAll,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editFields, setEditFields] = useState({ name: '', price: '', note: '' });

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditFields({
      name: item.name,
      price: item.price,
      note: item.note || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = (id) => {
    if (!editFields.name.trim()) return;
    const numPrice = Number(editFields.price);
    if (isNaN(numPrice) || numPrice < 0) return;

    onUpdateItem(id, {
      name: editFields.name.trim(),
      price: numPrice,
      note: editFields.note.trim(),
    });
    setEditingId(null);
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden flex flex-col">
      {/* Table Header Controls */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-amber-600" />
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800">
            Bill Items
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold font-mono">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        )}
      </div>

      {/* Table / Empty State */}
      {items.length === 0 ? (
        <div className="py-8 sm:py-12 px-4 text-center">
          <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto rounded-full bg-amber-50 flex items-center justify-center text-amber-600 mb-2 sm:mb-3">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h3 className="text-xs sm:text-sm font-bold text-slate-700 mb-1">
            No items in this bill yet
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Select items from the quick menu or enter custom items above to begin billing.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE VIEW: Card List for small screens (sm:hidden) */}
          <div className="sm:hidden divide-y divide-slate-100 p-2 space-y-2">
            {items.map((item, index) => {
              const isEditing = editingId === item.id;
              const itemAmount = calculateItemAmount(item.quantity, item.price);

              if (isEditing) {
                return (
                  <div key={item.id} className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-700">
                      <span>Edit Item #{index + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="p-1 rounded bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={editFields.name}
                      onChange={(e) => setEditFields({ ...editFields, name: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-sm"
                      placeholder="Item Name"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={editFields.price}
                        onChange={(e) => setEditFields({ ...editFields, price: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-sm"
                        placeholder="Price"
                      />
                      <input
                        type="text"
                        value={editFields.note}
                        onChange={(e) => setEditFields({ ...editFields, note: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                        placeholder="Note"
                      />
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {item.name}
                      </div>
                      {item.note && (
                        <div className="text-[11px] text-slate-400 font-mono">
                          {item.note.startsWith('@') ? item.note : `@${item.note}`}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900 font-mono text-sm">
                        ₹{itemAmount.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        @ ₹{Number(item.price).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    {/* Stepper */}
                    <div className="flex items-center gap-1.5 bg-slate-100 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => onChangeQuantity(item.id, -1)}
                        className="w-7 h-7 rounded flex items-center justify-center bg-white text-slate-700 shadow-2xs active:bg-slate-200 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold font-mono text-slate-900 text-xs">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQuantity(item.id, 1)}
                        className="w-7 h-7 rounded flex items-center justify-center bg-white text-slate-700 shadow-2xs active:bg-slate-200 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Edit & Delete */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-1.5 text-slate-400 hover:text-amber-700 rounded-lg cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* DESKTOP / TABLET VIEW: Standard Full Table (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Item Name</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => {
                  const isEditing = editingId === item.id;
                  const itemAmount = calculateItemAmount(item.quantity, item.price);

                  if (isEditing) {
                    return (
                      <tr key={item.id} className="bg-amber-50/60">
                        <td className="py-2 px-3 font-mono text-slate-400">
                          {index + 1}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={editFields.name}
                            onChange={(e) =>
                              setEditFields({ ...editFields, name: e.target.value })
                            }
                            className="w-full p-1 border border-amber-300 rounded bg-white text-xs text-slate-900"
                            placeholder="Item name"
                          />
                          <input
                            type="text"
                            value={editFields.note}
                            onChange={(e) =>
                              setEditFields({ ...editFields, note: e.target.value })
                            }
                            className="w-full p-1 mt-1 border border-amber-200 rounded bg-white text-[10px] text-slate-700"
                            placeholder="Note (e.g. @10)"
                          />
                        </td>
                        <td className="py-2 px-3 text-center font-bold">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={editFields.price}
                            onChange={(e) =>
                              setEditFields({ ...editFields, price: e.target.value })
                            }
                            className="w-20 p-1 border border-amber-300 rounded bg-white text-xs text-right font-mono text-slate-900"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          ₹{itemAmount.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                              title="Save changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="p-1 rounded bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-400 text-[11px]">
                        {index + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">
                          {item.name}
                        </div>
                        {item.note && (
                          <div className="text-[10px] text-slate-500 font-mono">
                            {item.note.startsWith('@') ? item.note : `@${item.note}`}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onChangeQuantity(item.id, -1)}
                            className="w-6 h-6 rounded flex items-center justify-center bg-slate-100 hover:bg-amber-100 hover:text-amber-700 text-slate-600 transition-colors cursor-pointer"
                            title="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center font-bold font-mono text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onChangeQuantity(item.id, 1)}
                            className="w-6 h-6 rounded flex items-center justify-center bg-slate-100 hover:bg-amber-100 hover:text-amber-700 text-slate-600 transition-colors cursor-pointer"
                            title="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        ₹{Number(item.price).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        ₹{itemAmount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-80 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Edit item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
