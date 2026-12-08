import { CURRENCIES, type CurrencyCode } from "./types";
import {
  emptyMonths,
  sampleSoftware,
  type MonthAmounts,
  type SoftwareBook,
  type SoftwareItem,
} from "./software";

const KEY = "pro-account.software.v1";

export function loadSoftware(currency: CurrencyCode): SoftwareBook {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return sampleSoftware(currency);
    const parsed = JSON.parse(raw) as unknown;
    return normalizeBook(parsed, currency);
  } catch {
    return sampleSoftware(currency);
  }
}

export function saveSoftware(book: SoftwareBook) {
  localStorage.setItem(KEY, JSON.stringify(book));
}

function normalizeBook(raw: unknown, currency: CurrencyCode): SoftwareBook {
  if (!raw || typeof raw !== "object") return sampleSoftware(currency);
  const record = raw as Partial<SoftwareBook>;
  const byYear: Record<string, SoftwareItem[]> = {};
  if (record.byYear && typeof record.byYear === "object") {
    Object.entries(record.byYear).forEach(([year, items]) => {
      if (!/^\d{4}$/.test(year) || !Array.isArray(items)) return;
      byYear[year] = items.map(normalizeItem).filter((item): item is SoftwareItem => item != null);
    });
  }
  const year = typeof record.year === "number" && Number.isInteger(record.year) ? record.year : 2026;
  return {
    currency: isCurrency(record.currency) ? record.currency : currency,
    year,
    byYear,
  };
}

function normalizeItem(raw: unknown): SoftwareItem | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Partial<SoftwareItem>;
  if (typeof record.id !== "string" || typeof record.name !== "string" || !Array.isArray(record.months)) return null;
  const months = emptyMonths();
  record.months.slice(0, 12).forEach((amount, index) => {
    if (typeof amount === "number" && Number.isFinite(amount)) months[index] = amount;
  });
  return { id: record.id, name: record.name, months: months as MonthAmounts };
}

function isCurrency(value: unknown): value is CurrencyCode {
  return CURRENCIES.some((currency) => currency.code === value);
}
