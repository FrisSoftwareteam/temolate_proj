import type { Books } from "./types";
import type { Result } from "./calc";

export type RowKind = "line" | "mid" | "subtotal" | "total" | "spacer";

export type StatementRow = {
  label: string;
  amount: number | null;
  kind: RowKind;
};

export function profitRows(books: Books, result: Result): StatementRow[] {
  return [
    { label: "Revenue", amount: books.revenue, kind: "line" },
    { label: "Cost of goods sold", amount: -books.cogs, kind: "line" },
    { label: "Gross profit", amount: result.grossProfit, kind: "subtotal" },
    { label: "Operating expenses", amount: -books.opex, kind: "line" },
    { label: "EBITDA", amount: result.ebitda, kind: "mid" },
    { label: "Depreciation and amortisation", amount: -books.depreciation, kind: "line" },
    { label: "Operating income", amount: result.operatingIncome, kind: "subtotal" },
    { label: "Interest", amount: -books.interest, kind: "line" },
    { label: "Profit before tax", amount: result.profitBeforeTax, kind: "subtotal" },
    { label: "Income tax", amount: -result.tax, kind: "line" },
    { label: "Net income", amount: result.netIncome, kind: "total" },
  ];
}

export function balanceRows(books: Books, result: Result): StatementRow[] {
  return [
    { label: "Cash", amount: books.cash, kind: "line" },
    { label: "Receivables", amount: books.receivables, kind: "line" },
    { label: "Inventory", amount: books.inventory, kind: "line" },
    { label: "Other current assets", amount: books.otherCurrentAssets, kind: "line" },
    { label: "Current assets", amount: result.currentAssets, kind: "subtotal" },
    { label: "Property, plant and equipment", amount: books.ppe, kind: "line" },
    { label: "Other non-current assets", amount: books.otherNonCurrentAssets, kind: "line" },
    { label: "Non-current assets", amount: result.nonCurrentAssets, kind: "subtotal" },
    { label: "Total assets", amount: result.totalAssets, kind: "total" },
    { label: "", amount: null, kind: "spacer" },
    { label: "Payables", amount: books.payables, kind: "line" },
    { label: "Short-term debt", amount: books.shortTermDebt, kind: "line" },
    { label: "Other current liabilities", amount: books.otherCurrentLiabilities, kind: "line" },
    { label: "Current liabilities", amount: result.currentLiabilities, kind: "subtotal" },
    { label: "Long-term debt", amount: books.longTermDebt, kind: "line" },
    { label: "Other non-current liabilities", amount: books.otherNonCurrentLiabilities, kind: "line" },
    { label: "Non-current liabilities", amount: result.nonCurrentLiabilities, kind: "subtotal" },
    { label: "Total liabilities", amount: result.totalLiabilities, kind: "subtotal" },
    { label: "Share capital", amount: books.shareCapital, kind: "line" },
    { label: "Retained earnings", amount: books.retainedEarnings, kind: "line" },
    { label: "Total equity", amount: result.totalEquity, kind: "subtotal" },
    { label: "Total liabilities and equity", amount: result.liabilitiesAndEquity, kind: "total" },
  ];
}

export function cashRows(books: Books, result: Result): StatementRow[] {
  return [
    { label: "Net income", amount: result.netIncome, kind: "line" },
    { label: "Depreciation added back", amount: books.depreciation, kind: "line" },
    { label: "Increase in receivables", amount: -books.changeReceivables, kind: "line" },
    { label: "Increase in inventory", amount: -books.changeInventory, kind: "line" },
    { label: "Increase in payables", amount: books.changePayables, kind: "line" },
    { label: "Other operating cash", amount: books.otherOperating, kind: "line" },
    { label: "Cash from operations", amount: result.operatingCash, kind: "subtotal" },
    { label: "Capital expenditure", amount: -books.capex, kind: "line" },
    { label: "Proceeds from asset sales", amount: books.assetSales, kind: "line" },
    { label: "Cash from investing", amount: result.investingCash, kind: "subtotal" },
    { label: "Debt issued", amount: books.debtIssued, kind: "line" },
    { label: "Debt repaid", amount: -books.debtRepaid, kind: "line" },
    { label: "Equity issued", amount: books.equityIssued, kind: "line" },
    { label: "Dividends", amount: -books.dividends, kind: "line" },
    { label: "Cash from financing", amount: result.financingCash, kind: "subtotal" },
    { label: "Net change in cash", amount: result.netCashChange, kind: "mid" },
    { label: "Opening cash", amount: books.openingCash, kind: "line" },
    { label: "Closing cash", amount: result.closingCash, kind: "total" },
    { label: "Cash on the balance sheet", amount: books.cash, kind: "line" },
    { label: "Difference", amount: result.cashGap, kind: "subtotal" },
  ];
}
