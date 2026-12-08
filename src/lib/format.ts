import type { CurrencyCode } from "./types";

export function money(value: number, currency: CurrencyCode): string {
  const amount = Object.is(value, -0) ? 0 : value;
  return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en-US", {
    style: "currency",
    currency,
    currencySign: "accounting",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function percent(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export function multiple(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}×`;
}

export function formatPlain(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
}

export function parseAmount(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, "").replace(/\s/g, "");
  if (trimmed === "" || trimmed === "-" || trimmed === "." || trimmed === "-." || trimmed === "(" || trimmed === ")") {
    return null;
  }
  const wrapped = /^\(.*\)$/.test(trimmed);
  const numeric = trimmed.replace(/[()]/g, "");
  const value = Number(numeric);
  if (!Number.isFinite(value)) return null;
  return wrapped ? -Math.abs(value) : value;
}
