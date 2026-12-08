import type { CurrencyCode } from "./types";
import { formatPlain, money, percent } from "./format";

export type FieldFormat = "money" | "percent" | "number";
export type FieldKind = "input" | "formula";
export type TemplateSource = "made" | "csv" | "picture";

export type TemplateField = {
  id: string;
  name: string;
  kind: FieldKind;
  value: number;
  formula: string;
  format: FieldFormat;
};

export type CalcTemplate = {
  id: string;
  name: string;
  currency: CurrencyCode;
  fields: TemplateField[];
  source: TemplateSource;
  note: string;
  image?: string;
  updatedAt: string;
};

export type FieldOutcome = {
  amount: number | null;
  error: string | null;
};

type Expr =
  | { type: "num"; value: number }
  | { type: "ref"; key: string; label: string }
  | { type: "neg"; expr: Expr }
  | { type: "bin"; op: "+" | "-" | "*" | "/"; left: Expr; right: Expr };

class FormulaError extends Error {}

export function createId(): string {
  return crypto.randomUUID();
}

export function createField(kind: FieldKind, name: string): TemplateField {
  return {
    id: createId(),
    name,
    kind,
    value: 0,
    formula: "",
    format: "money",
  };
}

export function nextFieldName(fields: TemplateField[], base: string): string {
  const taken = new Set(fields.map((field) => field.name.trim().toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let index = 2;
  while (taken.has(`${base} ${index}`.toLowerCase())) index += 1;
  return `${base} ${index}`;
}

export function sampleTemplate(): CalcTemplate {
  return {
    id: "sample-gross-margin",
    name: "Gross margin",
    currency: "NGN",
    source: "made",
    note: "A starting template. Change the values, or change the formulas.",
    updatedAt: "2026-12-07T00:00:00.000Z",
    fields: [
      { id: "sample-revenue", name: "Revenue", kind: "input", value: 12_400_000, formula: "", format: "money" },
      {
        id: "sample-cogs",
        name: "Cost of goods sold",
        kind: "input",
        value: 7_130_000,
        formula: "",
        format: "money",
      },
      {
        id: "sample-gross",
        name: "Gross profit",
        kind: "formula",
        value: 0,
        formula: "Revenue - Cost of goods sold",
        format: "money",
      },
      {
        id: "sample-margin",
        name: "Gross margin",
        kind: "formula",
        value: 0,
        formula: "Gross profit / Revenue",
        format: "percent",
      },
    ],
  };
}

export function blankTemplate(): CalcTemplate {
  return {
    id: createId(),
    name: "Untitled template",
    currency: "NGN",
    source: "made",
    note: "",
    updatedAt: new Date().toISOString(),
    fields: [createField("input", "Value"), createField("formula", "Result")],
  };
}

export function duplicateTemplate(template: CalcTemplate): CalcTemplate {
  return {
    ...template,
    id: createId(),
    name: `Copy of ${template.name}`,
    source: "made",
    note: "",
    updatedAt: new Date().toISOString(),
    fields: template.fields.map((field) => ({ ...field, id: createId() })),
  };
}

export function displayAmount(amount: number, format: FieldFormat, currency: CurrencyCode): string {
  if (format === "percent") return percent(amount);
  if (format === "number") return formatPlain(amount);
  return money(amount, currency);
}

export function percentPoints(ratio: number): number {
  return Math.round((ratio * 100 + Number.EPSILON) * 100) / 100;
}

export function evaluateTemplate(template: CalcTemplate): Record<string, FieldOutcome> {
  const counts = new Map<string, number>();
  for (const field of template.fields) {
    const key = field.name.trim().toLowerCase();
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const byId = new Map(template.fields.map((field) => [field.id, field]));
  const memo = new Map<string, number>();
  const outcomes: Record<string, FieldOutcome> = {};

  function resolve(id: string, stack: string[]): number {
    const cached = memo.get(id);
    if (cached != null) return cached;
    if (stack.includes(id)) throw new FormulaError("This formula refers to itself.");
    const field = byId.get(id);
    if (!field) throw new FormulaError("This row is missing.");
    if (field.kind === "input") {
      memo.set(id, field.value);
      return field.value;
    }
    const formula = field.formula.trim().replace(/^=+/, "");
    if (!formula) throw new FormulaError("Enter a formula.");
    const expr = parseFormula(formula, template.fields);
    const amount = evalExpr(expr, [...stack, id], resolve);
    if (!Number.isFinite(amount)) throw new FormulaError("This formula could not be calculated.");
    memo.set(id, amount);
    return amount;
  }

  for (const field of template.fields) {
    const key = field.name.trim().toLowerCase();
    const duplicate = Boolean(key) && (counts.get(key) ?? 0) > 1;
    try {
      const amount = resolve(field.id, []);
      outcomes[field.id] = {
        amount,
        error: duplicate ? "This name is used more than once." : null,
      };
    } catch (error) {
      outcomes[field.id] = {
        amount: null,
        error: error instanceof FormulaError ? error.message : "This formula could not be calculated.",
      };
    }
  }

  return outcomes;
}

function evalExpr(
  expr: Expr,
  stack: string[],
  resolve: (id: string, stack: string[]) => number,
): number {
  if (expr.type === "num") return expr.value;
  if (expr.type === "neg") return -evalExpr(expr.expr, stack, resolve);
  if (expr.type === "ref") return resolve(expr.key, stack);
  const left = evalExpr(expr.left, stack, resolve);
  const right = evalExpr(expr.right, stack, resolve);
  if (expr.op === "+") return left + right;
  if (expr.op === "-") return left - right;
  if (expr.op === "*") return left * right;
  if (right === 0) throw new FormulaError("Cannot divide by zero.");
  return left / right;
}

function parseFormula(formula: string, fields: TemplateField[]): Expr {
  const parser = new Parser(formula, fields);
  const expr = parser.parseExpression();
  if (!parser.done()) throw new FormulaError("This formula could not be read.");
  return expr;
}

class Parser {
  private index = 0;
  private source: string;
  private fields: TemplateField[];

  constructor(source: string, fields: TemplateField[]) {
    this.source = source;
    this.fields = fields;
  }

  done(): boolean {
    this.skip();
    return this.index >= this.source.length;
  }

  parseExpression(): Expr {
    let left = this.parseTerm();
    for (;;) {
      this.skip();
      const op = this.source[this.index];
      if (op !== "+" && op !== "-" && op !== "−") break;
      this.index += 1;
      left = { type: "bin", op: op === "−" ? "-" : op, left, right: this.parseTerm() };
    }
    return left;
  }

  private parseTerm(): Expr {
    let left = this.parseUnary();
    for (;;) {
      this.skip();
      const op = this.source[this.index];
      if (op !== "*" && op !== "×" && op !== "/" && op !== "÷") break;
      this.index += 1;
      const mapped = op === "×" ? "*" : op === "÷" ? "/" : op;
      left = { type: "bin", op: mapped, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): Expr {
    this.skip();
    const op = this.source[this.index];
    if (op === "-" || op === "−") {
      this.index += 1;
      return { type: "neg", expr: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Expr {
    this.skip();
    const char = this.source[this.index];
    if (!char) throw new FormulaError("This formula is incomplete.");
    if (char === "(") {
      this.index += 1;
      const expr = this.parseExpression();
      this.skip();
      if (this.source[this.index] !== ")") throw new FormulaError("This formula is missing a closing parenthesis.");
      this.index += 1;
      return expr;
    }
    const number = this.parseNumber();
    if (number) return number;
    const known = this.matchField();
    if (known) {
      this.index += known.length;
      const match = this.fields.filter((field) => field.name.trim().toLowerCase() === known.key);
      if (match.length === 0) throw new FormulaError(`Unknown name “${known.label}”.`);
      if (match.length > 1) throw new FormulaError(`“${known.label}” is used more than once.`);
      return { type: "ref", key: match[0].id, label: known.label };
    }
    const loose = this.source.slice(this.index).match(/^[A-Za-z][^+\-*/×÷()=]*/);
    if (loose) {
      const label = loose[0].trim();
      throw new FormulaError(`Unknown name “${label}”.`);
    }
    throw new FormulaError("This formula could not be read.");
  }

  private parseNumber(): Expr | null {
    const match = this.source.slice(this.index).match(/^(?:\d[\d,]*(?:\.\d+)?|\.\d+)%?/);
    if (!match) return null;
    this.index += match[0].length;
    const percentLiteral = match[0].endsWith("%");
    const value = Number(match[0].replace("%", "").replace(/,/g, ""));
    if (!Number.isFinite(value)) throw new FormulaError("This formula could not be read.");
    return { type: "num", value: percentLiteral ? value / 100 : value };
  }

  private matchField(): { key: string; label: string; length: number } | null {
    const rest = this.source.slice(this.index);
    const names = this.fields
      .map((field) => field.name.trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    for (const name of names) {
      const pattern = name.split(/\s+/).map(escapeRegex).join("\\s+");
      const match = rest.match(new RegExp(`^${pattern}(?![A-Za-z0-9])`, "i"));
      if (match) return { key: name.toLowerCase(), label: name, length: match[0].length };
    }
    return null;
  }

  private skip() {
    while (this.source[this.index] && /\s/.test(this.source[this.index])) this.index += 1;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
