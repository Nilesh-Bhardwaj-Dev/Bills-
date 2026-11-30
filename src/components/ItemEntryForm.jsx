import React, { useState, useRef } from 'react';
import { Plus, Minus, ShoppingCart, Tag, AlertCircle, PlusCircle } from 'lucide-react';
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

  const handleNameChange = (val) => {
    setName(val);
    if (error) setError('');
    const matched = POPULAR_ITEMS.find(
      (item) => item.name.toLowerCase() === val.trim().toLowerCase()
    );
    if (matched) {
      setPrice(matched.price);
      if (matched.note && !note) {
        setNote(matched.note);
      }
    }
  };

  const changeQuantity = (delta) => {
    setQuantity((prev) => Math.max(1, Number(prev || 1) + delta));
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between pb-3 mb-3 sm:mb-4 border-b border-slate-100">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-amber-600" />
          <span>Add Food Items</span>
        </h2>
        <span className="text-xs text-slate-500 font-medium">
          Amount:{' '}
          <span className="font-bold text-slate-900 font-mono text-sm">
            ₹{previewAmount.toFixed(2)}
          </span>
        </span>
      </div>

      {error && (
        <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick Menu Presets - Horizontally scrollable on mobile */}
      <div className="mb-3.5 sm:mb-4">
        <div className="text-[11px] font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
          <Tag className="w-3 h-3 text-amber-600" />
          <span>Quick Menu (Tap to select):</span>
        </div>
        <div className="flex overflow-x-auto pb-1.5 pt-0.5 gap-1.5 sm:flex-wrap no-scrollbar -mx-1 px-1">
          {POPULAR_ITEMS.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => handlePresetSelect(item)}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 border border-slate-200 rounded-xl text-xs text-slate-700 whitespace-nowrap cursor-pointer transition-all flex items-center gap-1.5 shrink-0 shadow-2xs active:scale-95"
            >
              <span className="font-medium text-slate-800">{item.name}</span>
              <span className="font-bold font-mono text-amber-700 text-[11px] bg-amber-100/60 px-1 py-0.2 rounded">
                ₹{item.price}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Entry Form */}
      <form onSubmit={handleAdd} className="space-y-3 sm:space-y-3.5">
        {/* Item Name */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Item Name <span className="text-rose-500">*</span>
          </label>
          <input
            ref={nameInputRef}
            type="text"
            list="popular-menu-items"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Mix Veg Paratha, Pav Bhaji, Samosa, Cold Coffee..."
            className="w-full px-3 py-2 text-base sm:text-xs border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[40px] sm:min-h-0 font-medium"
          />
          <datalist id="popular-menu-items">
            {POPULAR_ITEMS.map((item) => (
              <option key={item.name} value={item.name}>
                ₹{item.price}
              </option>
            ))}
          </datalist>
        </div>

        {/* Qty, Price & Note row */}
        <div className="grid grid-cols-12 gap-2 sm:gap-3">
          {/* Quantity with touch steppers */}
          <div className="col-span-5 sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Qty
            </label>
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50 min-h-[40px] sm:min-h-0">
              <button
                type="button"
                onClick={() => changeQuantity(-1)}
                className="w-8 sm:w-7 h-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full text-center py-1.5 bg-white text-slate-900 font-mono font-bold text-sm sm:text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => changeQuantity(1)}
                className="w-8 sm:w-7 h-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Unit Price */}
          <div className="col-span-7 sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Price (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">
                ₹
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0.00"
                className="w-full pl-6 pr-2.5 py-2 text-base sm:text-xs border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[40px] sm:min-h-0"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div className="col-span-12 sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Item Note <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Less Spicy, Extra Ice"
              className="w-full px-3 py-2 text-base sm:text-xs border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all min-h-[40px] sm:min-h-0"
            />
          </div>
        </div>

        {/* Add Item Button */}
        <button
          type="submit"
          className="w-full mt-2 py-3 sm:py-2.5 px-4 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm shadow-amber-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] min-h-[44px]"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Item to Bill</span>
        </button>
      </form>
    </div>
  );
}
