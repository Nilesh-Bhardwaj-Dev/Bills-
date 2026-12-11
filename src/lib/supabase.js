import { createClient } from '@supabase/supabase-js';
import {
  findDuplicateBill,
  computeNextAvailableBillNo,
  getDateStringsInRange,
  filterBillsByDateRange,
} from '../utils/billNumberUtils.js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== 'https://your-project-id.supabase.co'
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local fallback storage key for offline or pre-schema resilience
const LOCAL_STORAGE_BILLS_KEY = 'pretty_bakes_saved_bills';

function getLocalBills() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BILLS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Error reading local bills cache:', err);
    return [];
  }
}

function saveLocalBills(bills) {
  try {
    localStorage.setItem(LOCAL_STORAGE_BILLS_KEY, JSON.stringify(bills));
  } catch (err) {
    console.error('Error writing local bills cache:', err);
  }
}

/**
 * Check if a bill number already exists globally (trimmed, case-insensitive)
 * across Supabase and local cache, excluding `excludeId` when updating an existing bill.
 */
export async function checkDuplicateBillNumber(billNo, excludeId = null) {
  const trimmed = String(billNo ?? '').trim();
  if (!trimmed) {
    return { isDuplicate: false, existingBill: null, isEmpty: true, source: null };
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('bills')
        .select('id, bill_no, date, time, customer_name, cashier, grand_total, status')
        .ilike('bill_no', escapeIlikePattern(trimmed))
        .limit(20);

      if (!error && Array.isArray(data)) {
        const cloudMatch = findDuplicateBill(data, trimmed, excludeId);
        if (cloudMatch) {
          return { isDuplicate: true, existingBill: cloudMatch, source: 'cloud' };
        }
      }
    } catch (err) {
      console.warn('Supabase duplicate bill number check failed:', err);
    }
  }

  const localMatch = findDuplicateBill(getLocalBills(), trimmed, excludeId);
  if (localMatch) {
    return { isDuplicate: true, existingBill: localMatch, source: 'local' };
  }

  return {
    isDuplicate: false,
    existingBill: null,
    source: supabase ? 'cloud' : 'local',
  };
}

/**
 * Save or update a bill in Supabase (with automatic local storage fallback)
 */
export async function saveBillToCloud(billData, status = 'saved') {
  const record = {
    bill_no: String(billData.billNo || '').trim(),
    date: billData.date,
    time: billData.time,
    customer_name: billData.customerName || '',
    order_type: billData.orderType || 'Dine In',
    table_no: billData.tableNo || '1',
    payment_mode: billData.paymentMode || 'Cash',
    cashier: String(billData.cashier || 'biller').trim().toLowerCase(),
    paper_width: billData.paperWidth || '80mm',
    items: billData.items || [],
    total_qty: Number(billData.totalQty) || 0,
    subtotal: Number(billData.subtotal) || 0,
    grand_total: Number(billData.grandTotal) || 0,
    status: status, // 'saved' or 'printed'
    printed_at: status === 'printed' ? new Date().toISOString() : null,
  };

  if (!record.bill_no) {
    return {
      success: false,
      isEmptyBillNo: true,
      error: 'Bill number cannot be empty.',
    };
  }

  // If bill already has a cloud id or existing id, include it
  if (billData.id) {
    record.id = billData.id;
  }

  // Defensive duplicate check before mutating local cache or cloud DB
  const dupCheck = await checkDuplicateBillNumber(record.bill_no, record.id || null);
  if (dupCheck.isDuplicate) {
    return {
      success: false,
      isDuplicate: true,
      existingBill: dupCheck.existingBill,
      error: `Bill #${record.bill_no} already exists.`,
    };
  }

  // Update local cache strictly by id (never overwrite an older bill by bill_no)
  const localBills = getLocalBills();
  const existingIdx = record.id ? localBills.findIndex((b) => b.id === record.id) : -1;

  let updatedLocalRecord = {
    ...record,
    id: record.id || `local-${Date.now()}`,
    created_at: billData.created_at || new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    localBills[existingIdx] = { ...localBills[existingIdx], ...updatedLocalRecord };
  } else {
    localBills.unshift(updatedLocalRecord);
  }
  saveLocalBills(localBills);

  // If Supabase is configured, sync to cloud
  if (supabase) {
    try {
      let query;
      if (record.id && !record.id.startsWith('local-')) {
        query = supabase
          .from('bills')
          .update({
            ...record,
            created_at: billData.created_at || undefined,
          })
          .eq('id', record.id)
          .select()
          .single();
      } else {
        // Insert new record
        const { id: _id, ...insertData } = record;
        query = supabase
          .from('bills')
          .insert([insertData])
          .select()
          .single();
      }

      const { data, error } = await query;
      if (error) {
        console.warn('Supabase save error (falling back to local cache):', error.message);
        return { success: true, bill: updatedLocalRecord, isLocalOnly: true, error: error.message };
      }

      // Replace local record with full cloud record (having real UUID), matching strictly by id
      if (data) {
        const idx = localBills.findIndex(
          (b) => b.id === updatedLocalRecord.id || b.id === data.id
        );
        if (idx >= 0) {
          localBills[idx] = data;
          saveLocalBills(localBills);
        }
        return { success: true, bill: data, isLocalOnly: false };
      }
    } catch (err) {
      console.warn('Network error saving to Supabase:', err);
      return { success: true, bill: updatedLocalRecord, isLocalOnly: true, error: err.message };
    }
  }

  return { success: true, bill: updatedLocalRecord, isLocalOnly: true };
}

function mergeLocalBillsCache(fetchedBills, { status = 'all', searchQuery = '', cashier = 'all' } = {}) {
  const normalizedCashier = cashier && cashier !== 'all' ? String(cashier).trim().toLowerCase() : 'all';
  const hasSearch = Boolean(searchQuery && searchQuery.trim());

  if (status === 'all' && normalizedCashier === 'all' && !hasSearch) {
    saveLocalBills(fetchedBills);
    return;
  }

  const existing = getLocalBills();

  if (status === 'all' && !hasSearch && normalizedCashier !== 'all') {
    const otherUsersBills = existing.filter(
      (b) => String(b.cashier || '').trim().toLowerCase() !== normalizedCashier
    );
    saveLocalBills([...fetchedBills, ...otherUsersBills]);
    return;
  }

  const byKey = new Map();
  existing.forEach((b) => {
    const key = b.id || `billno:${b.bill_no}`;
    byKey.set(key, b);
  });
  fetchedBills.forEach((b) => {
    const key = b.id || `billno:${b.bill_no}`;
    byKey.set(key, b);
  });
  saveLocalBills(Array.from(byKey.values()));
}

function escapeIlikePattern(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Fetch bills with optional status, user/cashier, and search filtering
 */
export async function fetchBillsFromCloud({ status = 'all', searchQuery = '', cashier = 'all', limit = 200 } = {}) {
  const hasCashierFilter = cashier !== 'all' && cashier != null;
  const normalizedCashier = hasCashierFilter ? String(cashier).trim().toLowerCase() : 'all';

  if (hasCashierFilter && !normalizedCashier) {
    const empty = [];
    empty.isCloudSynced = true;
    empty.cloudError = null;
    return empty;
  }

  let cloudBills = null;
  let cloudError = null;

  if (supabase) {
    try {
      let query = supabase
        .from('bills')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      if (hasCashierFilter) {
        query = query.ilike('cashier', escapeIlikePattern(normalizedCashier));
      }

      if (searchQuery && searchQuery.trim()) {
        const q = searchQuery.trim();
        query = query.or(`bill_no.ilike.%${q}%,customer_name.ilike.%${q}%,cashier.ilike.%${q}%`);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        cloudBills = data;
        // Merge cloud bills into local cache without overwriting unrelated bills
        mergeLocalBillsCache(data, { status, searchQuery, cashier: normalizedCashier });
      } else if (error) {
        cloudError = error.message;
        console.warn('Supabase fetchBills error (using local cache):', error.message);
      }
    } catch (err) {
      cloudError = err.message;
      console.warn('Network error fetching from Supabase (using local cache):', err);
    }
  }

  // If cloud bills succeeded, return them
  if (cloudBills !== null) {
    cloudBills.isCloudSynced = true;
    cloudBills.cloudError = null;
    return cloudBills;
  }

  // Otherwise filter from local cache
  let local = getLocalBills();
  if (status && status !== 'all') {
    local = local.filter((b) => b.status === status);
  }
  if (hasCashierFilter) {
    local = local.filter((b) => String(b.cashier || '').trim().toLowerCase() === normalizedCashier);
  }
  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    local = local.filter(
      (b) =>
        (b.bill_no && b.bill_no.toLowerCase().includes(q)) ||
        (b.customer_name && b.customer_name.toLowerCase().includes(q)) ||
        (b.cashier && b.cashier.toLowerCase().includes(q))
    );
  }
  local.isCloudSynced = false;
  local.cloudError = cloudError;
  return local;
}

/**
 * Update the status of a bill (e.g. 'saved' -> 'printed')
 */
export async function updateBillStatusInCloud(id, newStatus) {
  // Update local cache
  const localBills = getLocalBills();
  const idx = localBills.findIndex((b) => b.id === id);
  if (idx >= 0) {
    localBills[idx].status = newStatus;
    if (newStatus === 'printed') {
      localBills[idx].printed_at = new Date().toISOString();
    }
    saveLocalBills(localBills);
  }

  if (supabase && id && !id.startsWith('local-')) {
    try {
      const updates = {
        status: newStatus,
        printed_at: newStatus === 'printed' ? new Date().toISOString() : null,
      };
      const { data, error } = await supabase
        .from('bills')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (!error && data) return data;
    } catch (err) {
      console.warn('Error updating bill status in Supabase:', err);
    }
  }

  return localBills[idx] || null;
}

/**
 * Delete a bill by ID
 */
export async function deleteBillFromCloud(id) {
  // Remove from local cache
  const localBills = getLocalBills().filter((b) => b.id !== id);
  saveLocalBills(localBills);

  if (supabase && id && !id.startsWith('local-')) {
    try {
      await supabase.from('bills').delete().eq('id', id);
    } catch (err) {
      console.warn('Error deleting bill from Supabase:', err);
    }
  }

  return true;
}

/**
 * Fetch highest bill number to ensure sequential auto-incrementing
 */
export async function fetchLatestBillNumberFromCloud() {
  let maxNum = 14384;

  const local = getLocalBills();
  local.forEach((row) => {
    const num = parseInt(row.bill_no, 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  });

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('bills')
        .select('bill_no')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!error && data && data.length > 0) {
        data.forEach((row) => {
          const num = parseInt(row.bill_no, 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        });
      }
    } catch (err) {
      console.warn('Error fetching latest bill number:', err);
    }
  }

  return maxNum;
}

/**
 * Compute the next unused bill number across both cloud bills and local cache.
 */
export async function fetchNextAvailableBillNumberFromCloud() {
  const allBillNos = getLocalBills().map((b) => b.bill_no);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('bills')
        .select('bill_no')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!error && Array.isArray(data)) {
        data.forEach((row) => {
          allBillNos.push(row.bill_no);
        });
      }
    } catch (err) {
      console.warn('Error fetching next available bill number:', err);
    }
  }

  return computeNextAvailableBillNo(allBillNos, 14384);
}

/**
 * Fetch all users' bills (read-only reference fields) within a date range [fromIso, toIso].
 */
export async function fetchBillsByDateRangeFromCloud(fromIso, toIso) {
  let cloudError = null;

  if (supabase) {
    try {
      const dateStrings = getDateStringsInRange(fromIso, toIso, 45);
      let query = supabase
        .from('bills')
        .select('id, bill_no, date, time, cashier, grand_total, status, created_at')
        .order('created_at', { ascending: false });

      if (dateStrings && dateStrings.length > 0) {
        query = query.in('date', dateStrings).limit(1000);
      } else {
        query = query.limit(1500);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return {
          bills: filterBillsByDateRange(data, fromIso, toIso),
          isCloudSynced: true,
          error: null,
        };
      }
      if (error) {
        cloudError = error.message;
        console.warn('Supabase date range fetch error (using local cache):', error.message);
      }
    } catch (err) {
      cloudError = err.message;
      console.warn('Network error fetching bills by date range:', err);
    }
  }

  return {
    bills: filterBillsByDateRange(getLocalBills(), fromIso, toIso),
    isCloudSynced: false,
    error: cloudError,
  };
}
