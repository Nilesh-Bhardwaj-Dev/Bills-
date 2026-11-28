/**
 * Calculations for billing
 */

export const calculateItemAmount = (quantity, price) => {
  const qty = Number(quantity) || 0;
  const unitPrice = Number(price) || 0;
  return Number((qty * unitPrice).toFixed(2));
};

export const calculateTotalQty = (items = []) => {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
};

export const calculateSubtotal = (items = []) => {
  const total = items.reduce((sum, item) => {
    const itemTotal = calculateItemAmount(item.quantity, item.price);
    return sum + itemTotal;
  }, 0);
  return Number(total.toFixed(2));
};

export const calculateGrandTotal = (items = []) => {
  // Direct subtotal without extra charges as per requirements
  return calculateSubtotal(items);
};
