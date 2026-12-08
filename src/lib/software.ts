import type { CurrencyCode } from "./types";

export const MONTHS = [
  { short: "Jan", name: "January" },
  { short: "Feb", name: "February" },
  { short: "Mar", name: "March" },
  { short: "Apr", name: "April" },
  { short: "May", name: "May" },
  { short: "Jun", name: "June" },
  { short: "Jul", name: "July" },
  { short: "Aug", name: "August" },
  { short: "Sep", name: "September" },
  { short: "Oct", name: "October" },
  { short: "Nov", name: "November" },
  { short: "Dec", name: "December" },
] as const;

export type MonthAmounts = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export type SoftwareItem = {
  id: string;
  name: string;
  months: MonthAmounts;
};

export type SoftwareBook = {
  currency: CurrencyCode;
  year: number;
  byYear: Record<string, SoftwareItem[]>;
};

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function emptyMonths(): MonthAmounts {
  return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
}

export function createSoftware(name = "New software"): SoftwareItem {
  return { id: crypto.randomUUID(), name, months: emptyMonths() };
}

function months(values: number[]): MonthAmounts {
  const next = emptyMonths();
  values.forEach((value, index) => {
    if (index < 12) next[index] = value;
  });
  return next;
}

export function sampleSoftware(currency: CurrencyCode = "NGN"): SoftwareBook {
  return {
    currency,
    year: 2026,
    byYear: {
      "2026": [
        {
          id: "software-microsoft",
          name: "Microsoft 365",
          months: months(Array.from({ length: 12 }, () => 1_860)),
        },
        {
          id: "software-cloud",
          name: "Cloud hosting",
          months: months([4_200, 4_350, 4_100, 4_480, 5_020, 4_760, 4_540, 4_610, 4_890, 5_140, 4_970, 5_220]),
        },
        {
          id: "software-payroll",
          name: "Payroll",
          months: months(Array.from({ length: 12 }, () => 640)),
        },
        {
          id: "software-design",
          name: "Design suite",
          months: months(Array.from({ length: 12 }, () => 720)),
        },
      ],
    },
  };
}

export function itemsForYear(book: SoftwareBook): SoftwareItem[] {
  return book.byYear[String(book.year)] ?? [];
}

export function rowTotal(item: SoftwareItem): number {
  return cents(item.months.reduce((sum, amount) => sum + amount, 0));
}

export function columnTotals(items: SoftwareItem[]): MonthAmounts {
  const totals = emptyMonths();
  items.forEach((item) => {
    item.months.forEach((amount, index) => {
      totals[index] = cents(totals[index] + amount);
    });
  });
  return totals;
}

export function annualTotal(items: SoftwareItem[]): number {
  return cents(columnTotals(items).reduce((sum, amount) => sum + amount, 0));
}

export function busiestMonth(items: SoftwareItem[]): { index: number; amount: number } | null {
  const totals = columnTotals(items);
  if (totals.every((amount) => amount === 0)) return null;
  let index = 0;
  totals.forEach((amount, month) => {
    if (amount > totals[index]) index = month;
  });
  return { index, amount: totals[index] };
}

export function isSampleSoftware(book: SoftwareBook): boolean {
  const sample = sampleSoftware(book.currency);
  return book.year === sample.year && JSON.stringify(book.byYear) === JSON.stringify(sample.byYear);
}
