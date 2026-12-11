import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  calculateSubtotal,
  calculateTotalQty,
  calculateGrandTotal,
} from '../utils/calculations';
import {
  formatDateDDMMYY,
  formatTimeHHMM,
  generateNextBillNo,
} from '../utils/formatters';
import { DEFAULT_CASHIER, ORDER_TYPES, SHOP_NAME } from '../utils/constants';
import {
  PAPER_MODES,
  PAPER_WIDTH_STORAGE_KEY,
  VALID_PAPER_MODES,
} from '../utils/a4Layout';
import {
  checkDuplicateBillNumber,
  fetchNextAvailableBillNumberFromCloud,
} from '../lib/supabase';

// Initial sample items matching reference receipt
const SAMPLE_RECEIPT_ITEMS = [
  {
    id: 'item-1',
    name: 'Ghar Ka Swaad Thali',
    quantity: 1,
    price: 160.00,
    note: '',
  },
  {
    id: 'item-2',
    name: 'Paneer Paratha',
    quantity: 2,
    price: 120.00,
    note: '',
  },
  {
    id: 'item-3',
    name: 'Bottled Water',
    quantity: 2,
    price: 10.00,
    note: '@10',
  },
];

export function useBilling(initialCashier = DEFAULT_CASHIER) {
  const normalizedInitialCashier = (initialCashier || DEFAULT_CASHIER).trim().toLowerCase();
  const [shopName, setShopName] = useState(SHOP_NAME);
  const [billId, setBillId] = useState(null);
  const [billNo, setBillNoState] = useState('14384');
  const [duplicateBill, setDuplicateBill] = useState(null);
  const [suggestedNextBillNo, setSuggestedNextBillNo] = useState('');
  const [isCheckingBillNo, setIsCheckingBillNo] = useState(false);
  const hasManualBillNoRef = useRef(false);

  const setBillNo = useCallback((nextValue) => {
    hasManualBillNoRef.current = true;
    setBillNoState(nextValue);
    setDuplicateBill(null);
    setSuggestedNextBillNo('');
  }, []);
  const [date, setDate] = useState(() => formatDateDDMMYY());
  const [time, setTime] = useState(() => formatTimeHHMM());
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState(ORDER_TYPES.DINE_IN);
  const [tableNo, setTableNo] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [cashier, setCashier] = useState(normalizedInitialCashier);
  const [paperWidth, setPaperWidthState] = useState(() => {
    try {
      const saved = localStorage.getItem(PAPER_WIDTH_STORAGE_KEY);
      if (saved && VALID_PAPER_MODES.includes(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return PAPER_MODES.THERMAL_80;
  });

  const setPaperWidth = useCallback((nextWidth) => {
    const normalized = VALID_PAPER_MODES.includes(nextWidth)
      ? nextWidth
      : PAPER_MODES.THERMAL_80;
    setPaperWidthState(normalized);
    try {
      localStorage.setItem(PAPER_WIDTH_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage access errors
    }
  }, []);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [billStatus, setBillStatus] = useState('saved');

  // Auto-sync next unused bill number from Supabase on mount
  useEffect(() => {
    let cancelled = false;
    async function syncBillNo() {
      try {
        const nextAvailable = await fetchNextAvailableBillNumberFromCloud();
        if (!cancelled && nextAvailable && !hasManualBillNoRef.current) {
          setBillNoState(nextAvailable);
        }
      } catch (err) {
        console.warn('Failed to sync bill number from cloud:', err);
      }
    }
    syncBillNo();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced live duplicate bill number check as the cashier types
  useEffect(() => {
    let cancelled = false;
    const trimmed = String(billNo || '').trim();

    const timer = setTimeout(async () => {
      if (!trimmed) {
        if (!cancelled) {
          setDuplicateBill(null);
          setSuggestedNextBillNo('');
          setIsCheckingBillNo(false);
        }
        return;
      }

      if (!cancelled) {
        setIsCheckingBillNo(true);
      }

      try {
        const result = await checkDuplicateBillNumber(trimmed, billId);
        if (cancelled) return;

        if (result.isDuplicate) {
          const nextNo = await fetchNextAvailableBillNumberFromCloud();
          if (!cancelled) {
            setDuplicateBill(result.existingBill);
            setSuggestedNextBillNo(nextNo);
          }
        } else {
          setDuplicateBill(null);
          setSuggestedNextBillNo('');
        }
      } catch (err) {
        console.warn('Live duplicate bill check failed:', err);
      } finally {
        if (!cancelled) {
          setIsCheckingBillNo(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [billNo, billId]);

  const applyNextAvailableBillNo = useCallback(async () => {
    try {
      const nextNo = await fetchNextAvailableBillNumberFromCloud();
      hasManualBillNoRef.current = false;
      setBillNoState(nextNo);
      setDuplicateBill(null);
      setSuggestedNextBillNo('');
      setError('');
      return nextNo;
    } catch (err) {
      console.warn('Could not fetch next available bill number:', err);
      if (suggestedNextBillNo) {
        setBillNoState(suggestedNextBillNo);
        setDuplicateBill(null);
        setError('');
        return suggestedNextBillNo;
      }
      return billNo;
    }
  }, [suggestedNextBillNo, billNo]);

  const reportDuplicateBill = useCallback((existingBill, nextNo = '') => {
    setDuplicateBill(existingBill || null);
    if (nextNo) {
      setSuggestedNextBillNo(nextNo);
    }
  }, []);

  // Calculations
  const totalQty = useMemo(() => calculateTotalQty(items), [items]);
  const subtotal = useMemo(() => calculateSubtotal(items), [items]);
  const grandTotal = useMemo(() => calculateGrandTotal(items), [items]);

  // Refresh current date/time
  const refreshDateTime = useCallback(() => {
    const now = new Date();
    setDate(formatDateDDMMYY(now));
    setTime(formatTimeHHMM(now));
  }, []);

  // Add Item
  const addItem = useCallback((itemData) => {
    setError('');

    const name = itemData.name?.trim();
    const qty = Number(itemData.quantity);
    const price = Number(itemData.price);
    const note = itemData.note?.trim() || '';

    // Validations
    if (!name) {
      setError('Item name cannot be empty.');
      return false;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('Quantity must be greater than 0.');
      return false;
    }
    if (isNaN(price) || price < 0) {
      setError('Price cannot be negative.');
      return false;
    }

    // Check if item with exact same name and price exists, increment qty
    const existingIndex = items.findIndex(
      (it) => it.name.toLowerCase() === name.toLowerCase() && it.price === price && it.note === note
    );

    if (existingIndex !== -1) {
      setItems((prev) => {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + qty,
        };
        return next;
      });
    } else {
      const newItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name,
        quantity: qty,
        price,
        note,
      };
      setItems((prev) => [...prev, newItem]);
    }

    return true;
  }, [items]);

  // Update item
  const updateItem = useCallback((id, updates) => {
    setError('');
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === id) {
          const updated = { ...it, ...updates };
          if (updated.quantity <= 0) updated.quantity = 1;
          if (updated.price < 0) updated.price = 0;
          return updated;
        }
        return it;
      })
    );
  }, []);

  // Update quantity with stepper (+1 or -1)
  const changeQuantity = useCallback((id, delta) => {
    setItems((prev) =>
      prev
        .map((it) => {
          if (it.id === id) {
            const newQty = it.quantity + delta;
            return newQty > 0 ? { ...it, quantity: newQty } : null;
          }
          return it;
        })
        .filter(Boolean)
    );
  }, []);

  // Remove item
  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  // Clear all items
  const clearItems = useCallback(() => {
    setItems([]);
  }, []);

  // Start a new bill
  const startNewBill = useCallback(() => {
    const currentNum = parseInt(billNo, 10);
    const nextNum = !isNaN(currentNum) ? String(currentNum + 1) : generateNextBillNo();
    hasManualBillNoRef.current = false;
    setBillId(null);
    setBillNoState(nextNum);
    setDuplicateBill(null);
    setSuggestedNextBillNo('');
    refreshDateTime();
    setCustomerName('');
    setTableNo('');
    setPaymentMode('Cash');
    setOrderType(ORDER_TYPES.DINE_IN);
    setCashier((initialCashier || DEFAULT_CASHIER).trim().toLowerCase());
    setItems([]);
    setBillStatus('saved');
    setError('');

    // Reconcile with cloud in case another cashier saved a bill concurrently
    fetchNextAvailableBillNumberFromCloud()
      .then((cloudNext) => {
        if (cloudNext && !hasManualBillNoRef.current) {
          setBillNoState(cloudNext);
        }
      })
      .catch((err) => {
        console.warn('Could not sync next bill number on new bill:', err);
      });
  }, [billNo, refreshDateTime, initialCashier]);

  // Load sample bill (reference receipt)
  const loadReferenceBill = useCallback(() => {
    hasManualBillNoRef.current = true;
    setBillId(null);
    setBillNoState('14384');
    setDuplicateBill(null);
    setSuggestedNextBillNo('');
    setDate('20/11/26');
    setTime('20:31');
    setCustomerName('');
    setTableNo('6');
    setPaymentMode('Cash');
    setOrderType(ORDER_TYPES.DINE_IN);
    setCashier((initialCashier || DEFAULT_CASHIER).trim().toLowerCase());
    setItems(SAMPLE_RECEIPT_ITEMS);
    setBillStatus('saved');
    setError('');
  }, [initialCashier]);

  // Load an existing bill from History
  const loadExistingBill = useCallback((bill) => {
    hasManualBillNoRef.current = true;
    setBillId(bill.id || null);
    setBillNoState(bill.bill_no || bill.billNo || '');
    setDuplicateBill(null);
    setSuggestedNextBillNo('');
    setDate(bill.date || formatDateDDMMYY());
    setTime(bill.time || formatTimeHHMM());
    setCustomerName(bill.customer_name || bill.customerName || '');
    setTableNo(bill.table_no || bill.tableNo || '');
    setPaymentMode(bill.payment_mode || bill.paymentMode || 'Cash');
    setOrderType(bill.order_type || bill.orderType || ORDER_TYPES.DINE_IN);
    setCashier(bill.cashier || initialCashier || DEFAULT_CASHIER);
    setItems(Array.isArray(bill.items) ? bill.items : []);
    setBillStatus(bill.status || 'saved');
    setError('');
  }, [initialCashier]);

  const billData = useMemo(
    () => ({
      id: billId,
      shopName,
      billNo,
      date,
      time,
      customerName,
      cashier,
      orderType,
      tableNo,
      paymentMode,
      paperWidth,
      items,
      totalQty,
      subtotal,
      grandTotal,
      status: billStatus,
    }),
    [
      billId,
      shopName,
      billNo,
      date,
      time,
      customerName,
      cashier,
      orderType,
      tableNo,
      paymentMode,
      paperWidth,
      items,
      totalQty,
      subtotal,
      grandTotal,
      billStatus,
    ]
  );

  return {
    billData,
    billId,
    setBillId,
    shopName,
    setShopName,
    billNo,
    setBillNo,
    duplicateBill,
    suggestedNextBillNo,
    isCheckingBillNo,
    applyNextAvailableBillNo,
    reportDuplicateBill,
    date,
    setDate,
    time,
    setTime,
    customerName,
    setCustomerName,
    orderType,
    setOrderType,
    tableNo,
    setTableNo,
    paymentMode,
    setPaymentMode,
    cashier,
    setCashier,
    paperWidth,
    setPaperWidth,
    items,
    setItems,
    totalQty,
    subtotal,
    grandTotal,
    error,
    setError,
    billStatus,
    setBillStatus,
    addItem,
    updateItem,
    changeQuantity,
    removeItem,
    clearItems,
    startNewBill,
    loadReferenceBill,
    loadExistingBill,
    refreshDateTime,
  };
}
