import { CURRENCIES, type CurrencyCode } from "./types";
import { sampleTemplate, type CalcTemplate, type FieldFormat, type FieldKind, type TemplateField, type TemplateSource } from "./template";

const KEY = "pro-account.templates.v1";
const FORMATS = new Set<FieldFormat>(["money", "percent", "number"]);
const KINDS = new Set<FieldKind>(["input", "formula"]);
const SOURCES = new Set<TemplateSource>(["made", "csv", "picture"]);

export function loadTemplates(): CalcTemplate[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [sampleTemplate()];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [sampleTemplate()];
    return parsed.map(normalizeTemplate).filter((template): template is CalcTemplate => template != null);
  } catch {
    return [sampleTemplate()];
  }
}

export function saveTemplates(templates: CalcTemplate[]) {
  localStorage.setItem(KEY, JSON.stringify(templates));
}

function normalizeTemplate(raw: unknown): CalcTemplate | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Partial<CalcTemplate>;
  if (typeof record.id !== "string" || typeof record.name !== "string" || !Array.isArray(record.fields)) return null;
  const fields = record.fields.map(normalizeField).filter((field): field is TemplateField => field != null);
  const currency = isCurrency(record.currency) ? record.currency : "NGN";
  const image = typeof record.image === "string" && record.image.startsWith("data:image") && record.image.length < 200_000
    ? record.image
    : undefined;
  return {
    id: record.id,
    name: record.name,
    currency,
    fields,
    source: isSource(record.source) ? record.source : "made",
    note: typeof record.note === "string" ? record.note : "",
    image,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : new Date().toISOString(),
  };
}

function normalizeField(raw: unknown): TemplateField | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Partial<TemplateField>;
  if (typeof record.id !== "string" || typeof record.name !== "string") return null;
  if (!isKind(record.kind) || !isFormat(record.format)) return null;
  if (typeof record.value !== "number" || !Number.isFinite(record.value)) return null;
  if (typeof record.formula !== "string") return null;
  return {
    id: record.id,
    name: record.name,
    kind: record.kind,
    value: record.value,
    formula: record.formula,
    format: record.format,
  };
}

function isCurrency(value: unknown): value is CurrencyCode {
  return CURRENCIES.some((currency) => currency.code === value);
}

function isKind(value: unknown): value is FieldKind {
  return typeof value === "string" && KINDS.has(value as FieldKind);
}

function isFormat(value: unknown): value is FieldFormat {
  return typeof value === "string" && FORMATS.has(value as FieldFormat);
}

function isSource(value: unknown): value is TemplateSource {
  return typeof value === "string" && SOURCES.has(value as TemplateSource);
}
