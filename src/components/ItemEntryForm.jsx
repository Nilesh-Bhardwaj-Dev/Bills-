import React, { useState, useRef } from 'react';
import { Plus, Minus, ShoppingCart, Tag, AlertCircle } from 'lucide-react';
import { calculateItemAmount } from '../utils/calculations';
import { POPULAR_ITEMS } from '../utils/constants';

export default function ItemEntryForm({ onAddItem, error, setError }) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const nameInputRef = useRef(null);

  const previewAmount = calculateItemAmount(quantity, price || 0);

  const handleAdd = (e) => {
    e?.preventDefault();

    if (!name.trim()) {
      setError('Please enter an item name.');
      nameInputRef.current?.focus();
      return;
    }

    const numQty = Number(quantity);
    if (isNaN(numQty) || numQty <= 0) {
      setError('Quantity must be at least 1.');
      return;
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice < 0) {
      setError('Price must be a valid positive number.');
      return;
    }

    const success = onAddItem({
      name: name.trim(),
      quantity: numQty,
      price: numPrice,
      note: note.trim(),
    });

    if (success) {
      // Clear form
      setName('');
      setQuantity(1);
      setPrice('');
      setNote('');
      setError('');
      nameInputRef.current?.focus();
    }
  };

  const handlePresetSelect = (preset) => {
    setName(preset.name);
    setPrice(preset.price);
    setNote(preset.note || '');
    setQuantity(1);
    setError('');
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-amber-600" />
          <span>Add Food Items</span>
        </h2>
        <span className="text-xs text-slate-500 font-medium">
          Amount Preview:{' '}
          <span className="font-bold text-slate-900 font-mono">
            ₹{previewAmount.toFixed(2)}
          </span>
        </span>
      </div>

      {error && (
        <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Entry Form */}
      <form onSubmit={handleAdd} className="space-y-4">
        {/* Item Name */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Item Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Ghar Ka Swaad Thali, Paneer Paratha, Masala Chai..."
              className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all"
            />
            <Tag className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
          </div>
        </div>

        {/* Quantity, Unit Price and Note */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Quantity */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Quantity <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, Number(q) - 1))}
                className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="flex-1 w-full text-center py-1.5 font-bold font-mono text-xs text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => Number(q) + 1)}
                className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Unit Price */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Unit Price (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.5"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0.00"
                className="w-full pl-6 pr-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all"
              />
              <span className="absolute left-2.5 top-1.5 text-slate-400 font-semibold text-xs">
                ₹
              </span>
            </div>
          </div>

          {/* Note / Variant (Optional) */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Note / Variant <span className="text-slate-400 font-normal">(e.g. @10)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. @10, Extra Butter"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all"
            />
          </div>
        </div>

        {/* Add Button */}
        <button
          type="submit"
          className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 active:scale-[0.99] text-white rounded-lg text-xs font-bold shadow-sm shadow-amber-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Item to Bill</span>
        </button>
      </form>

      {/* Popular Cafe Presets */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Quick Menu Shortcuts:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_ITEMS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => handlePresetSelect(preset)}
              className="px-2 py-1 bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-md text-[11px] text-slate-700 hover:text-amber-800 transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>{preset.name}</span>
              <span className="font-mono font-semibold text-slate-500">
                ₹{preset.price}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
