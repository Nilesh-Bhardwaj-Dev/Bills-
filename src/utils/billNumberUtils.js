/**
 * Pure utilities for bill number uniqueness and DD/MM/YY date range handling.
 */

export function normalizeBillNo(value) {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * Find a conflicting bill in `bills` matching `candidateBillNo` (trimmed, case-insensitive),
 * excluding `excludeId` when updating an existing bill loaded from history.
 */
export function findDuplicateBill(bills = [], candidateBillNo, excludeId = null) {
  const target = normalizeBillNo(candidateBillNo);
  if (!target || !Array.isArray(bills)) {
    return null;
  }

  for (const bill of bills) {
    if (!bill) continue;
    const candidate = normalizeBillNo(bill.bill_no ?? bill.billNo);
    if (!candidate || candidate !== target) continue;
    if (excludeId != null && bill.id != null && String(bill.id) === String(excludeId)) {
      continue;
    }
    return bill;
  }

  return null;
}

/**
 * Compute the next unused numeric bill number strictly greater than
 * both `fallbackMin` and the highest existing numeric bill number.
 */
export function computeNextAvailableBillNo(existingBillNos = [], fallbackMin = 14384) {
  const normalizedSet = new Set();
  let maxNum = Number.isFinite(fallbackMin) ? fallbackMin : 14384;

  if (Array.isArray(existingBillNos)) {
    for (const raw of existingBillNos) {
      const norm = normalizeBillNo(raw);
      if (!norm) continue;
      normalizedSet.add(norm);
      if (/^\d+$/.test(norm)) {
        const parsed = parseInt(norm, 10);
        if (!Number.isNaN(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    }
  }

  let candidate = maxNum + 1;
  while (normalizedSet.has(String(candidate))) {
    candidate += 1;
  }

  return String(candidate);
}

/**
 * Parse DD/MM/YY, DD/MM/YYYY, or YYYY-MM-DD into YYYY-MM-DD (or '' if invalid).
 */
export function parseBillDateToIso(dateStr) {
  const raw = String(dateStr ?? '').trim();
  if (!raw) return '';

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    return '';
  }

  const parts = raw.split('/');
  if (parts.length === 3) {
    const dayNum = Number(parts[0]);
    const monthNum = Number(parts[1]);
    let yearStr = parts[2].trim();

    if (!/^\d{1,2}$/.test(parts[0].trim()) || !/^\d{1,2}$/.test(parts[1].trim())) {
      return '';
    }
    if (yearStr.length === 2 && /^\d{2}$/.test(yearStr)) {
      yearStr = Number(yearStr) > 50 ? `19${yearStr}` : `20${yearStr}`;
    } else if (!/^\d{4}$/.test(yearStr)) {
      return '';
    }

    const yearNum = Number(yearStr);
    if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31 || yearNum < 1900) {
      return '';
    }

    return `${yearStr}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
  }

  return '';
}

export function formatIsoToDDMMYY(isoStr) {
  const iso = parseBillDateToIso(isoStr);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year.slice(-2)}`;
}

export function formatIsoToDDMMYYYY(isoStr) {
  const iso = parseBillDateToIso(isoStr);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function getTodayIso() {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoFromUtcDate(utcDate) {
  const y = String(utcDate.getUTCFullYear());
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoParts(isoStr) {
  const iso = parseBillDateToIso(isoStr);
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/**
 * Shift an ISO date string by `daysDelta` using UTC calendar math (DST-safe).
 */
export function shiftIsoDate(isoStr, daysDelta) {
  const parts = parseIsoParts(isoStr);
  if (!parts) return '';
  const utc = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + Number(daysDelta || 0)));
  return isoFromUtcDate(utc);
}

/**
 * Return { fromIso, toIso } covering the full calendar month of `isoStr`.
 */
export function getMonthRangeForIso(isoStr) {
  const parts = parseIsoParts(isoStr);
  if (!parts) {
    const today = getTodayIso();
    return getMonthRangeForIso(today);
  }
  const startUtc = new Date(Date.UTC(parts.y, parts.m - 1, 1));
  const endUtc = new Date(Date.UTC(parts.y, parts.m, 0));
  return {
    fromIso: isoFromUtcDate(startUtc),
    toIso: isoFromUtcDate(endUtc),
  };
}

/**
 * Normalize a [fromIso, toIso] pair so start <= end.
 */
export function normalizeIsoRange(fromIso, toIso) {
  const a = parseBillDateToIso(fromIso);
  const b = parseBillDateToIso(toIso);
  if (!a && !b) return null;
  const start = a || b;
  const end = b || a;
  return start <= end ? { start, end } : { start: end, end: start };
}

/**
 * Generate all DD/MM/YY and DD/MM/YYYY date strings between fromIso and toIso (inclusive).
 * Returns null if the range exceeds `maxDays` so callers can fall back to a broad query.
 */
export function getDateStringsInRange(fromIso, toIso, maxDays = 45) {
  const range = normalizeIsoRange(fromIso, toIso);
  if (!range) return null;

  const startParts = parseIsoParts(range.start);
  const endParts = parseIsoParts(range.end);
  if (!startParts || !endParts) return null;

  const startMs = Date.UTC(startParts.y, startParts.m - 1, startParts.d);
  const endMs = Date.UTC(endParts.y, endParts.m - 1, endParts.d);
  const totalDays = Math.floor((endMs - startMs) / 86400000) + 1;

  if (totalDays > maxDays) {
    return null;
  }

  const seen = new Set();
  for (let i = 0; i < totalDays; i += 1) {
    const iso = isoFromUtcDate(new Date(startMs + i * 86400000));
    const ddmmyy = formatIsoToDDMMYY(iso);
    const ddmmyyyy = formatIsoToDDMMYYYY(iso);
    if (ddmmyy) seen.add(ddmmyy);
    if (ddmmyyyy) seen.add(ddmmyyyy);
  }

  return Array.from(seen);
}

/**
 * Filter bills matching `fromIso <= parsedDate <= toIso` and sort newest date first,
 * then highest bill number first.
 */
export function filterBillsByDateRange(bills = [], fromIso, toIso) {
  const range = normalizeIsoRange(fromIso, toIso);
  if (!range || !Array.isArray(bills)) return [];

  const matched = bills.filter((bill) => {
    if (!bill) return false;
    const iso = parseBillDateToIso(bill.date);
    if (!iso) return false;
    return iso >= range.start && iso <= range.end;
  });

  matched.sort((a, b) => {
    const isoA = parseBillDateToIso(a.date);
    const isoB = parseBillDateToIso(b.date);
    if (isoA !== isoB) {
      return isoB.localeCompare(isoA);
    }

    const noA = String(a.bill_no ?? a.billNo ?? '').trim();
    const noB = String(b.bill_no ?? b.billNo ?? '').trim();
    const numA = /^\d+$/.test(noA) ? parseInt(noA, 10) : NaN;
    const numB = /^\d+$/.test(noB) ? parseInt(noB, 10) : NaN;

    if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
      return numB - numA;
    }
    return noB.localeCompare(noA);
  });

  return matched;
}
