import type { Result } from "./calc";
import { multiple, percent } from "./format";

export type Tone = "steady" | "watch" | "tight" | "quiet";

export type Reading = {
  label: string;
  value: string;
  note: string;
  tone: Tone;
};

function higherIsBetter(value: number | null, steadyAt: number, watchAt: number): Tone {
  if (value == null) return "quiet";
  if (value >= steadyAt) return "steady";
  if (value >= watchAt) return "watch";
  return "tight";
}

export function readings(result: Result): Reading[] {
  const interestTone: Tone =
    result.interestCoverage == null
      ? "quiet"
      : result.interestCoverage >= 4
        ? "steady"
        : result.interestCoverage >= 2
          ? "watch"
          : "tight";

  const leverageTone: Tone =
    result.totalEquity <= 0
      ? "tight"
      : result.debtToEquity == null
        ? "quiet"
        : result.debtToEquity <= 1
          ? "steady"
          : result.debtToEquity <= 2
            ? "watch"
            : "tight";

  return [
    {
      label: "Gross margin",
      value: percent(result.grossMargin),
      note: "Share of revenue left after cost of goods sold.",
      tone: higherIsBetter(result.grossMargin, 0.4, 0.25),
    },
    {
      label: "Net margin",
      value: percent(result.netMargin),
      note: "Share of revenue left after tax.",
      tone: higherIsBetter(result.netMargin, 0.1, 0.05),
    },
    {
      label: "Current ratio",
      value: multiple(result.currentRatio),
      note:
        result.currentRatio == null
          ? "No current liabilities in this period."
          : "Current assets cover short-term obligations.",
      tone: higherIsBetter(result.currentRatio, 1.5, 1),
    },
    {
      label: "Quick ratio",
      value: multiple(result.quickRatio),
      note: "Current assets excluding inventory, against current liabilities.",
      tone: higherIsBetter(result.quickRatio, 1, 0.8),
    },
    {
      label: "Debt to equity",
      value: result.totalEquity <= 0 ? "—" : multiple(result.debtToEquity),
      note: result.totalEquity <= 0 ? "Equity is not positive." : "Liabilities for each unit of equity.",
      tone: leverageTone,
    },
    {
      label: "Interest cover",
      value: multiple(result.interestCoverage),
      note:
        result.interestCoverage == null
          ? "No interest in this period."
          : "Operating income divided by interest.",
      tone: interestTone,
    },
  ];
}
