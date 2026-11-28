/**
 * Formatting utilities for dates, times, currency and receipt fields
 */

export const formatCurrency = (amount, includeSymbol = true) => {
  const num = Number(amount) || 0;
  const formatted = num.toFixed(2);
  return includeSymbol ? `₹${formatted}` : formatted;
};

export const formatDateDDMMYY = (date = new Date()) => {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

export const formatTimeHHMM = (date = new Date()) => {
  const d = new Date(date);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

let currentBillCounter = 14384;

export const generateNextBillNo = () => {
  currentBillCounter += 1;
  return String(currentBillCounter);
};

export const getInitialBillNo = () => {
  return String(currentBillCounter);
};
