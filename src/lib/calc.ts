import type { Books } from "./types";

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function ratio(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  return numerator / denominator;
}

export type Result = {
  grossProfit: number;
  ebitda: number;
  operatingIncome: number;
  profitBeforeTax: number;
  tax: number;
  netIncome: number;
  grossMargin: number | null;
  ebitdaMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  currentAssets: number;
  nonCurrentAssets: number;
  totalAssets: number;
  currentLiabilities: number;
  nonCurrentLiabilities: number;
  totalLiabilities: number;
  totalEquity: number;
  liabilitiesAndEquity: number;
  imbalance: number;
  balanced: boolean;
  operatingCash: number;
  investingCash: number;
  financingCash: number;
  netCashChange: number;
  closingCash: number;
  cashGap: number;
  cashReconciled: boolean;
  currentRatio: number | null;
  quickRatio: number | null;
  debtToEquity: number | null;
  returnOnEquity: number | null;
  returnOnAssets: number | null;
  interestCoverage: number | null;
  fixedCosts: number;
  contributionMargin: number | null;
  breakEvenRevenue: number | null;
  marginOfSafety: number | null;
};

export function calculate(books: Books): Result {
  const grossProfit = cents(books.revenue - books.cogs);
  const ebitda = cents(grossProfit - books.opex);
  const operatingIncome = cents(ebitda - books.depreciation);
  const profitBeforeTax = cents(operatingIncome - books.interest);
  const tax = profitBeforeTax > 0 ? cents(profitBeforeTax * (books.taxRate / 100)) : 0;
  const netIncome = cents(profitBeforeTax - tax);

  const currentAssets = cents(books.cash + books.receivables + books.inventory + books.otherCurrentAssets);
  const nonCurrentAssets = cents(books.ppe + books.otherNonCurrentAssets);
  const totalAssets = cents(currentAssets + nonCurrentAssets);

  const currentLiabilities = cents(books.payables + books.shortTermDebt + books.otherCurrentLiabilities);
  const nonCurrentLiabilities = cents(books.longTermDebt + books.otherNonCurrentLiabilities);
  const totalLiabilities = cents(currentLiabilities + nonCurrentLiabilities);
  const totalEquity = cents(books.shareCapital + books.retainedEarnings);
  const liabilitiesAndEquity = cents(totalLiabilities + totalEquity);
  const imbalance = cents(totalAssets - liabilitiesAndEquity);

  const operatingCash = cents(
    netIncome +
      books.depreciation -
      books.changeReceivables -
      books.changeInventory +
      books.changePayables +
      books.otherOperating,
  );
  const investingCash = cents(-books.capex + books.assetSales);
  const financingCash = cents(books.debtIssued - books.debtRepaid + books.equityIssued - books.dividends);
  const netCashChange = cents(operatingCash + investingCash + financingCash);
  const closingCash = cents(books.openingCash + netCashChange);
  const cashGap = cents(books.cash - closingCash);

  const fixedCosts = cents(books.opex + books.depreciation + books.interest);
  const contributionMargin = ratio(grossProfit, books.revenue);
  const breakEvenRevenue =
    contributionMargin != null && contributionMargin > 0 ? cents(fixedCosts / contributionMargin) : null;

  return {
    grossProfit,
    ebitda,
    operatingIncome,
    profitBeforeTax,
    tax,
    netIncome,
    grossMargin: ratio(grossProfit, books.revenue),
    ebitdaMargin: ratio(ebitda, books.revenue),
    operatingMargin: ratio(operatingIncome, books.revenue),
    netMargin: ratio(netIncome, books.revenue),
    currentAssets,
    nonCurrentAssets,
    totalAssets,
    currentLiabilities,
    nonCurrentLiabilities,
    totalLiabilities,
    totalEquity,
    liabilitiesAndEquity,
    imbalance,
    balanced: Math.abs(imbalance) < 0.5,
    operatingCash,
    investingCash,
    financingCash,
    netCashChange,
    closingCash,
    cashGap,
    cashReconciled: Math.abs(cashGap) < 0.5,
    currentRatio: ratio(currentAssets, currentLiabilities),
    quickRatio: ratio(currentAssets - books.inventory, currentLiabilities),
    debtToEquity: totalEquity > 0 ? ratio(totalLiabilities, totalEquity) : null,
    returnOnEquity: totalEquity > 0 ? ratio(netIncome, totalEquity) : null,
    returnOnAssets: ratio(netIncome, totalAssets),
    interestCoverage: books.interest === 0 ? null : operatingIncome / books.interest,
    fixedCosts,
    contributionMargin,
    breakEvenRevenue,
    marginOfSafety: breakEvenRevenue == null ? null : ratio(books.revenue - breakEvenRevenue, books.revenue),
  };
}
