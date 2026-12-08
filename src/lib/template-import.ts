import { parseAmount } from "./format";
import { createId, type CalcTemplate, type FieldFormat, type FieldKind, type TemplateField, type TemplateSource } from "./template";
import type { CurrencyCode } from "./types";

export const exampleCsv = `Name,Kind,Amount,Formula,Format
Revenue,value,12400000,,money
Cost of goods sold,value,7130000,,money
Gross profit,result,,Revenue - Cost of goods sold,money
Gross margin,result,,Gross profit / Revenue,percent
`;

export type ImportResult = {
  fields: TemplateField[];
  note: string;
  error: string | null;
};

export function parseCsv(text: string): ImportResult {
  const rows = parseRows(text);
  if (rows.length === 0) {
    return { fields: [], note: "", error: "That file has no rows." };
  }

  const header = isHeader(rows[0]) ? rows[0].map((cell) => cell.toLowerCase()) : null;
  const body = header ? rows.slice(1) : rows;
  if (body.length === 0) {
    return { fields: [], note: "", error: "That file has headings, but no rows." };
  }

  const columns = header ? columnIndex(header) : null;
  const fields: TemplateField[] = [];
  let skipped = 0;

  for (const row of body) {
    const field = columns ? fieldFromMapped(row, columns) : fieldFromLoose(row);
    if (field) fields.push(field);
    else skipped += 1;
  }

  if (fields.length === 0) {
    return {
      fields: [],
      note: "",
      error: "No values or formulas were found. Use columns Name, Kind, Amount, Formula, and Format.",
    };
  }

  const note =
    skipped > 0
      ? `Imported ${fields.length} rows. ${skipped} ${skipped === 1 ? "row was" : "rows were"} skipped.`
      : `Imported ${fields.length} rows from a CSV.`;
  return { fields, note, error: null };
}

export function parsePictureText(text: string): ImportResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { fields: [], note: "", error: "No text could be read from that picture." };
  }

  const commaLines = lines.filter((line) => line.includes(",") || line.includes(";"));
  if (commaLines.length >= 2 && commaLines.length >= lines.length * 0.5) {
    const asCsv = parseCsv(lines.join("\n"));
    if (asCsv.fields.length > 0) {
      return { ...asCsv, note: `Read ${asCsv.fields.length} rows from the picture. Check them before you rely on the results.` };
    }
  }

  const fields: TemplateField[] = [];
  for (const line of lines) {
    const field = fieldFromPictureLine(line);
    if (field) fields.push(field);
  }

  if (fields.length === 0) {
    return {
      fields: [],
      note: "",
      error: "No figures could be read. Use a clear picture of a table, with a name and an amount on each line.",
    };
  }

  return {
    fields,
    note: `Read ${fields.length} rows from the picture. Check the names, amounts, and formulas before you rely on the results.`,
    error: null,
  };
}

export function templateFromImport(
  name: string,
  result: ImportResult,
  source: TemplateSource,
  currency: CurrencyCode,
  image?: string,
): CalcTemplate {
  return {
    id: createId(),
    name: name.trim() || "Uploaded template",
    currency,
    fields: result.fields,
    source,
    note: result.note,
    image,
    updatedAt: new Date().toISOString(),
  };
}

function fieldFromPictureLine(line: string): TemplateField | null {
  const formula = line.match(/^(.+?)\s*=\s*(.+)$/);
  if (formula && looksLikeFormula(formula[2])) {
    return makeField("formula", cleanName(formula[1]), 0, formula[2].trim(), guessFormat(formula[1], formula[2]));
  }

  const amount = line.match(/^(.*?)[\s:]+(\(?-?[A-Z$£€₦]*[0-9][0-9,]*(?:\.\d+)?%?\)?)$/i);
  if (!amount) return null;
  const name = cleanName(amount[1]);
  if (!name || /^page$/i.test(name)) return null;
  const figure = parseFigure(amount[2], name);
  if (!figure) return null;
  if (/\b(year|ended|page|date)\b/i.test(name) && figure.value >= 1900 && figure.value <= 2100) return null;
  return makeField("input", name, figure.value, "", figure.format);
}

function fieldFromMapped(row: string[], columns: ColumnIndex): TemplateField | null {
  const name = cleanName(cell(row, columns.name));
  if (!name) return null;
  const formulaCell = cell(row, columns.formula);
  const amountCell = cell(row, columns.amount);
  const kind = resolveKind(cell(row, columns.kind), formulaCell);
  const chosenFormat = resolveFormat(cell(row, columns.format), name, amountCell, formulaCell);
  if (kind === "formula") {
    return makeField("formula", name, 0, formulaCell.replace(/^=+/, "").trim(), chosenFormat);
  }
  const figure = parseFigure(amountCell, name);
  let value = figure?.value ?? 0;
  const format = figure?.format === "percent" ? "percent" : chosenFormat;
  if (format === "percent" && figure?.format !== "percent" && Math.abs(value) > 1) value /= 100;
  return makeField("input", name, value, "", format);
}

function fieldFromLoose(row: string[]): TemplateField | null {
  const name = cleanName(row[0] ?? "");
  if (!name) return null;
  const second = row[1]?.trim() ?? "";
  const third = row[2]?.trim() ?? "";
  if (KIND_WORDS.has(second.toLowerCase())) {
    return fieldFromMapped(row, { name: 0, kind: 1, amount: 2, formula: 3, format: 4 });
  }
  if (looksLikeFormula(second) && !looksLikeNumber(second)) {
    return makeField("formula", name, 0, second.replace(/^=+/, "").trim(), guessFormat(name, second));
  }
  if (looksLikeFormula(third)) {
    return makeField("formula", name, 0, third.replace(/^=+/, "").trim(), guessFormat(name, third));
  }
  const figure = parseFigure(second, name);
  return makeField("input", name, figure?.value ?? 0, "", figure?.format ?? "money");
}

const KIND_WORDS = new Set([
  "value",
  "input",
  "amount",
  "figure",
  "entry",
  "result",
  "formula",
  "calc",
  "calculation",
]);

type ColumnIndex = {
  name: number;
  kind: number;
  amount: number;
  formula: number;
  format: number;
};

function columnIndex(header: string[]): ColumnIndex {
  return {
    name: findColumn(header, ["name", "label", "item", "account", "line", "description"]),
    kind: findColumn(header, ["kind", "type", "role"]),
    amount: findColumn(header, ["amount", "value", "number", "figure"]),
    formula: findColumn(header, ["formula", "calculation", "expression", "calc"]),
    format: findColumn(header, ["format", "display"]),
  };
}

function findColumn(header: string[], names: string[]): number {
  return header.findIndex((cell) => names.includes(cell));
}

function cell(row: string[], index: number): string {
  if (index < 0) return "";
  return row[index]?.trim() ?? "";
}

function resolveKind(kindCell: string, formulaCell: string): FieldKind {
  const kind = kindCell.toLowerCase();
  if (["result", "formula", "calc", "calculation"].includes(kind)) return "formula";
  if (["value", "input", "amount", "figure", "entry"].includes(kind)) return "input";
  return looksLikeFormula(formulaCell) ? "formula" : "input";
}

function resolveFormat(formatCell: string, name: string, amountCell: string, formulaCell: string): FieldFormat {
  const format = formatCell.toLowerCase();
  if (["percent", "percentage", "%"].includes(format)) return "percent";
  if (["number", "plain"].includes(format)) return "number";
  if (["money", "currency"].includes(format)) return "money";
  return guessFormat(name, `${amountCell} ${formulaCell}`);
}

function guessFormat(name: string, detail: string): FieldFormat {
  if (/%/.test(detail) || /\b(margin|rate|percent|percentage)\b/i.test(name)) return "percent";
  return "money";
}

function parseFigure(raw: string, name: string): { value: number; format: FieldFormat } | null {
  const text = raw.trim();
  if (!text) return null;
  const markedPercent = text.includes("%");
  const cleaned = text.replace(/[$£€₦]/g, "").replace(/%/g, "");
  const parsed = parseAmount(cleaned);
  if (parsed == null) return null;
  const namedPercent = /\b(margin|rate|percent|percentage)\b/i.test(name);
  const asPercent = markedPercent || (namedPercent && Math.abs(parsed) > 1 && Math.abs(parsed) <= 100);
  if (asPercent) return { value: parsed / 100, format: "percent" };
  return { value: parsed, format: "money" };
}

function looksLikeFormula(value: string): boolean {
  const text = value.trim().replace(/^=/, "");
  if (!text) return false;
  return /[A-Za-z]/.test(text) && /[+\-*/×÷]/.test(text);
}

function looksLikeNumber(value: string): boolean {
  return parseAmount(value.replace(/[$£€₦%]/g, "")) != null && !/[A-Za-z]/.test(value);
}

function cleanName(value: string): string {
  return value.replace(/^[\s\-–—:|]+/, "").replace(/[\s:|]+$/, "").replace(/\s+/g, " ").trim();
}

function makeField(kind: FieldKind, name: string, value: number, formula: string, format: FieldFormat): TemplateField {
  return { id: createId(), name, kind, value, formula, format };
}

function isHeader(row: string[]): boolean {
  const words = new Set([
    "name",
    "label",
    "item",
    "account",
    "line",
    "description",
    "kind",
    "type",
    "role",
    "value",
    "amount",
    "number",
    "figure",
    "formula",
    "calculation",
    "expression",
    "calc",
    "format",
    "display",
  ]);
  const hits = row.filter((cell) => words.has(cell.trim().toLowerCase())).length;
  return hits >= 2;
}

function parseRows(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "").trim();
  if (!source) return [];
  const commas = (source.match(/,/g) ?? []).length;
  const semis = (source.match(/;/g) ?? []).length;
  const delimiter = semis > commas ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else quoted = false;
      } else cell += char;
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === delimiter) {
      row.push(cell.trim());
      cell = "";
      continue;
    }
    if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      cell = "";
      if (row.some((item) => item !== "")) rows.push(row);
      row = [];
      continue;
    }
    cell += char;
  }

  row.push(cell.trim());
  if (row.some((item) => item !== "")) rows.push(row);
  return rows;
}
