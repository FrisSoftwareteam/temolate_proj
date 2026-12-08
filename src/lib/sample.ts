import type { Books } from "./types";

export const sampleBooks: Books = {
  company: "Harland & Co.",
  period: "Year ended 31 December 2026",
  currency: "NGN",
  revenue: 12_400_000,
  cogs: 7_130_000,
  opex: 2_860_000,
  depreciation: 410_000,
  interest: 180_000,
  taxRate: 24,
  cash: 1_640_000,
  receivables: 1_480_000,
  inventory: 980_000,
  otherCurrentAssets: 160_000,
  ppe: 3_250_000,
  otherNonCurrentAssets: 420_000,
  payables: 890_000,
  shortTermDebt: 420_000,
  otherCurrentLiabilities: 310_000,
  longTermDebt: 1_850_000,
  otherNonCurrentLiabilities: 140_000,
  shareCapital: 2_000_000,
  retainedEarnings: 2_320_000,
  openingCash: 800_000,
  changeReceivables: 120_000,
  changeInventory: 40_000,
  changePayables: 75_000,
  otherOperating: 0,
  capex: 520_000,
  assetSales: 30_000,
  debtIssued: 200_000,
  debtRepaid: 260_000,
  equityIssued: 0,
  dividends: 318_200,
};

export function blankBooks(books: Books): Books {
  const next = { ...books };
  (Object.keys(next) as (keyof Books)[]).forEach((key) => {
    if (typeof next[key] === "number") {
      (next[key] as number) = 0;
    }
  });
  return next;
}

export function isBlank(books: Books): boolean {
  return (Object.keys(books) as (keyof Books)[]).every((key) => typeof books[key] !== "number" || books[key] === 0);
}

export function isSample(books: Books): boolean {
  return (Object.keys(sampleBooks) as (keyof Books)[]).every((key) => books[key] === sampleBooks[key]);
}
