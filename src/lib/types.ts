export const CURRENCIES = [
  { code: "NGN", label: "NGN · Naira" },
  { code: "USD", label: "USD · US dollar" },
  { code: "EUR", label: "EUR · Euro" },
  { code: "GBP", label: "GBP · Pound" },
  { code: "GHS", label: "GHS · Cedi" },
  { code: "KES", label: "KES · Shilling" },
  { code: "ZAR", label: "ZAR · Rand" },
  { code: "CAD", label: "CAD · Canadian dollar" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export type Books = {
  company: string;
  period: string;
  currency: CurrencyCode;
  revenue: number;
  cogs: number;
  opex: number;
  depreciation: number;
  interest: number;
  taxRate: number;
  cash: number;
  receivables: number;
  inventory: number;
  otherCurrentAssets: number;
  ppe: number;
  otherNonCurrentAssets: number;
  payables: number;
  shortTermDebt: number;
  otherCurrentLiabilities: number;
  longTermDebt: number;
  otherNonCurrentLiabilities: number;
  shareCapital: number;
  retainedEarnings: number;
  openingCash: number;
  changeReceivables: number;
  changeInventory: number;
  changePayables: number;
  otherOperating: number;
  capex: number;
  assetSales: number;
  debtIssued: number;
  debtRepaid: number;
  equityIssued: number;
  dividends: number;
};

export type NumericKey = {
  [Key in keyof Books]: Books[Key] extends number ? Key : never;
}[keyof Books];
