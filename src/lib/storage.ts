import { sampleBooks } from "./sample";
import { CURRENCIES, type Books, type CurrencyCode } from "./types";

const KEY = "pro-account.books.v1";

function isCurrency(value: unknown): value is CurrencyCode {
  return CURRENCIES.some((currency) => currency.code === value);
}

export function loadBooks(): Books {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return sampleBooks;
    const parsed = JSON.parse(raw) as Partial<Books>;
    const next: Books = { ...sampleBooks };
    (Object.keys(sampleBooks) as (keyof Books)[]).forEach((key) => {
      const value = parsed[key];
      if (typeof sampleBooks[key] === "number" && typeof value === "number" && Number.isFinite(value)) {
        (next[key] as number) = value;
      } else if (key !== "currency" && typeof sampleBooks[key] === "string" && typeof value === "string") {
        (next[key] as string) = value;
      }
    });
    if (isCurrency(parsed.currency)) next.currency = parsed.currency;
    return next;
  } catch {
    return sampleBooks;
  }
}

export function saveBooks(books: Books) {
  localStorage.setItem(KEY, JSON.stringify(books));
}
