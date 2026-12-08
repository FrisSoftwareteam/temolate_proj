import { useEffect, useMemo, useRef, useState } from "react";
import { AmountField } from "./AmountField";
import { exampleCsv, parseCsv, parsePictureText, templateFromImport } from "../lib/template-import";
import { picturePreview, readPicture } from "../lib/read-picture";
import { loadTemplates, saveTemplates } from "../lib/template-store";
import {
  blankTemplate,
  createField,
  displayAmount,
  duplicateTemplate,
  evaluateTemplate,
  nextFieldName,
  percentPoints,
  type CalcTemplate,
  type FieldFormat,
  type TemplateField,
} from "../lib/template";
import { CURRENCIES, type CurrencyCode } from "../lib/types";

const FORMATS: { value: FieldFormat; label: string }[] = [
  { value: "money", label: "Money" },
  { value: "percent", label: "Percent" },
  { value: "number", label: "Number" },
];

export function Templates() {
  const [templates, setTemplates] = useState<CalcTemplate[]>(() => loadTemplates());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const csvInput = useRef<HTMLInputElement>(null);
  const pictureInput = useRef<HTMLInputElement>(null);
  const active = templates.find((template) => template.id === activeId) ?? null;

  useEffect(() => {
    saveTemplates(templates);
  }, [templates]);

  function openNew() {
    const created = blankTemplate();
    setTemplates((current) => [created, ...current]);
    setActiveId(created.id);
    setMessage(null);
  }

  async function onCsv(file: File) {
    if (file.size > 1_000_000) {
      setMessage("That CSV is too large.");
      return;
    }
    const imported = parseCsv(await file.text());
    if (!imported.fields.length) {
      setMessage(imported.error ?? "That CSV has no rows.");
      return;
    }
    const template = templateFromImport(file.name.replace(/\.csv$/i, ""), imported, "csv", "NGN");
    setTemplates((current) => [template, ...current]);
    setActiveId(template.id);
    setMessage(null);
  }

  async function onPicture(file: File) {
    if (!file.type.startsWith("image/")) {
      setMessage("Choose a PNG, JPG, or WEBP picture.");
      return;
    }
    if (file.size > 10_000_000) {
      setMessage("That picture is too large. Use one under 10 MB.");
      return;
    }
    setReading("Reading the picture…");
    setMessage(null);
    try {
      const [text, image] = await Promise.all([
        readPicture(file, setReading),
        picturePreview(file),
      ]);
      const imported = parsePictureText(text);
      if (!imported.fields.length) {
        setMessage(imported.error ?? "No figures could be read from that picture.");
        return;
      }
      const template = templateFromImport(
        file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " "),
        imported,
        "picture",
        "NGN",
        image,
      );
      setTemplates((current) => [template, ...current]);
      setActiveId(template.id);
    } catch {
      setMessage("The picture could not be read. Try a clearer image, or upload a CSV.");
    } finally {
      setReading(null);
    }
  }

  return (
    <div className="templates">
      <input
        ref={csvInput}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void onCsv(file);
        }}
      />
      <input
        ref={pictureInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void onPicture(file);
        }}
      />

      {active ? (
        <TemplateEditor
          template={active}
          onBack={() => setActiveId(null)}
          onChange={(template) =>
            setTemplates((current) => current.map((item) => (item.id === template.id ? template : item)))
          }
          onDuplicate={() => {
            const copy = duplicateTemplate(active);
            setTemplates((current) => [copy, ...current]);
            setActiveId(copy.id);
          }}
          onDelete={() => {
            setTemplates((current) => current.filter((item) => item.id !== active.id));
            setActiveId(null);
          }}
        />
      ) : (
        <TemplateLibrary
          templates={templates}
          message={message}
          reading={reading}
          onOpen={setActiveId}
          onNew={openNew}
          onUploadCsv={() => csvInput.current?.click()}
          onUploadPicture={() => pictureInput.current?.click()}
          onExample={downloadExample}
        />
      )}
    </div>
  );
}

function downloadExample() {
  const url = URL.createObjectURL(new Blob([exampleCsv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "pro-account-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function TemplateLibrary({
  templates,
  message,
  reading,
  onOpen,
  onNew,
  onUploadCsv,
  onUploadPicture,
  onExample,
}: {
  templates: CalcTemplate[];
  message: string | null;
  reading: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onUploadCsv: () => void;
  onUploadPicture: () => void;
  onExample: () => void;
}) {
  return (
    <>
      <div className="template-head">
        <div>
          <p className="kicker">Templates</p>
          <h2>Calculations you can reuse</h2>
          <p className="panel-lead">
            A value is a figure you enter. A result is a formula that uses those names. Upload a CSV, or a picture of a
            table, and Pro Account turns the rows into a template.
          </p>
        </div>
        <div className="template-actions">
          <button type="button" className="solid" onClick={onNew} disabled={Boolean(reading)}>
            New template
          </button>
          <button type="button" className="line" onClick={onUploadCsv} disabled={Boolean(reading)}>
            Upload CSV
          </button>
          <button type="button" className="line" onClick={onUploadPicture} disabled={Boolean(reading)}>
            Upload picture
          </button>
        </div>
      </div>

      {reading ? (
        <div className="status ok" role="status">
          <p>{reading}</p>
        </div>
      ) : null}
      {message ? (
        <div className="status warn" role="status">
          <p>{message}</p>
        </div>
      ) : null}

      {templates.length === 0 ? (
        <div className="empty">
          <h2>No templates yet.</h2>
          <p>Create one, or upload a CSV or a picture of the rows you want to calculate.</p>
        </div>
      ) : (
        <div className="template-list">
          {templates.map((template) => {
            const values = template.fields.filter((field) => field.kind === "input").length;
            const results = template.fields.filter((field) => field.kind === "formula").length;
            return (
              <button key={template.id} type="button" className="template-card" onClick={() => onOpen(template.id)}>
                {template.image ? <img src={template.image} alt="" /> : null}
                <span className="template-card-title">{template.name || "Untitled template"}</span>
                <p>
                  {values} {values === 1 ? "value" : "values"} · {results} {results === 1 ? "result" : "results"}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <p className="method">
        A CSV uses the columns Name, Kind, Amount, Formula, and Format. Kind is <em>value</em> or <em>result</em>.
        Format is money, percent, or number. A picture should show one row at a time, such as “Revenue 12,400,000” or
        “Gross profit = Revenue - Cost of goods sold”.{" "}
        <button type="button" className="text-button" onClick={onExample}>
          Download an example CSV
        </button>
      </p>
    </>
  );
}

function TemplateEditor({
  template,
  onBack,
  onChange,
  onDuplicate,
  onDelete,
}: {
  template: CalcTemplate;
  onBack: () => void;
  onChange: (template: CalcTemplate) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const outcomes = useMemo(() => evaluateTemplate(template), [template]);
  const values = template.fields.filter((field) => field.kind === "input");
  const results = template.fields.filter((field) => field.kind === "formula");

  function commit(next: CalcTemplate) {
    onChange({ ...next, updatedAt: new Date().toISOString() });
  }

  function patchField(id: string, patch: Partial<TemplateField>) {
    commit({
      ...template,
      fields: template.fields.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    });
  }

  function changeFormat(field: TemplateField, format: FieldFormat) {
    let value = field.value;
    if (field.kind === "input" && format === "percent" && field.format !== "percent" && Math.abs(value) > 1) {
      value /= 100;
    }
    if (field.kind === "input" && format !== "percent" && field.format === "percent" && Math.abs(value) <= 1) {
      value *= 100;
    }
    patchField(field.id, { format, value });
  }

  function addField(kind: TemplateField["kind"]) {
    const name = nextFieldName(template.fields, kind === "input" ? "Value" : "Result");
    commit({ ...template, fields: [...template.fields, createField(kind, name)] });
  }

  return (
    <div className="template-workspace">
      <section className="panel">
        <button type="button" className="text-button" onClick={onBack}>
          All templates
        </button>
        <div className="editor-title">
          <input
            className="template-title"
            aria-label="Template name"
            value={template.name}
            onChange={(event) => commit({ ...template, name: event.target.value })}
          />
          <label className="format-field">
            <span>Currency</span>
            <select
              aria-label="Template currency"
              value={template.currency}
              onChange={(event) => commit({ ...template, currency: event.target.value as CurrencyCode })}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code}
                </option>
              ))}
            </select>
          </label>
        </div>
        {template.note ? <p className="panel-lead">{template.note}</p> : null}

        <section className="group">
          <h3>Values</h3>
          <p className="group-hint">Figures you type. Other rows can use these names.</p>
          {values.map((field) => (
            <FieldRow
              key={field.id}
              field={field}
              error={outcomes[field.id]?.error ?? null}
              onName={(name) => patchField(field.id, { name })}
              onValue={(value) => patchField(field.id, { value: field.format === "percent" ? value / 100 : value })}
              onFormula={() => undefined}
              onFormat={(format) => changeFormat(field, format)}
              onRemove={() => commit({ ...template, fields: template.fields.filter((item) => item.id !== field.id) })}
            />
          ))}
          <button type="button" className="line add-row" onClick={() => addField("input")}>
            Add value
          </button>
        </section>

        <section className="group">
          <h3>Results</h3>
          <p className="group-hint">
            Formulas can use value names, other results, + − * /, and parentheses. 10% is ten percent.
          </p>
          {results.map((field) => (
            <FieldRow
              key={field.id}
              field={field}
              error={outcomes[field.id]?.error ?? null}
              onName={(name) => patchField(field.id, { name })}
              onValue={() => undefined}
              onFormula={(formula) => patchField(field.id, { formula })}
              onFormat={(format) => changeFormat(field, format)}
              onRemove={() => commit({ ...template, fields: template.fields.filter((item) => item.id !== field.id) })}
            />
          ))}
          <button type="button" className="line add-row" onClick={() => addField("formula")}>
            Add result
          </button>
        </section>

        <div className="editor-tools">
          <button type="button" className="line" onClick={onDuplicate}>
            Duplicate
          </button>
          {confirmDelete ? (
            <span className="confirm-delete">
              Delete this template?
              <button type="button" className="line danger" onClick={onDelete}>
                Delete
              </button>
              <button type="button" className="line" onClick={() => setConfirmDelete(false)}>
                Keep
              </button>
            </span>
          ) : (
            <button type="button" className="line danger" onClick={() => setConfirmDelete(true)}>
              Delete template
            </button>
          )}
        </div>
      </section>

      <div className="statement-wrap">
        <article className="statement">
          <header className="statement-head">
            <p className="kicker">Results</p>
            <h2>{template.name || "Untitled template"}</h2>
          </header>
          {template.image ? <img className="template-preview" src={template.image} alt="Uploaded template" /> : null}
          {template.fields.length === 0 ? (
            <p className="footnote">Add a value or a result.</p>
          ) : (
            <table>
              <tbody>
                {template.fields.map((field) => {
                  const outcome = outcomes[field.id];
                  const amount = outcome?.amount;
                  const lastFormula = [...template.fields].reverse().find((item) => item.kind === "formula");
                  const rowClass =
                    field.kind === "formula" ? (field.id === lastFormula?.id ? "row-total" : "row-subtotal") : "row-line";
                  return (
                    <tr key={field.id} className={rowClass}>
                      <th scope="row">
                        <span className="result-name">{field.name || "Untitled"}</span>
                        {field.kind === "formula" ? (
                          <span className="result-formula">{field.formula.trim() || "No formula yet"}</span>
                        ) : null}
                        {outcome?.error ? <span className="result-error">{outcome.error}</span> : null}
                      </th>
                      <td className={amount != null && amount < 0 ? "negative" : undefined}>
                        {amount == null ? "—" : displayAmount(amount, field.format, template.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </article>
      </div>
    </div>
  );
}

function FieldRow({
  field,
  error,
  onName,
  onValue,
  onFormula,
  onFormat,
  onRemove,
}: {
  field: TemplateField;
  error: string | null;
  onName: (name: string) => void;
  onValue: (value: number) => void;
  onFormula: (formula: string) => void;
  onFormat: (format: FieldFormat) => void;
  onRemove: () => void;
}) {
  return (
    <div className="template-row">
      <input
        className="text-input"
        aria-label={field.kind === "input" ? "Value name" : "Result name"}
        value={field.name}
        onChange={(event) => onName(event.target.value)}
      />
      {field.kind === "input" ? (
        <AmountField
          compact
          label={field.name || "Value"}
          suffix={field.format === "percent" ? "%" : undefined}
          value={field.format === "percent" ? percentPoints(field.value) : field.value}
          onChange={onValue}
        />
      ) : (
        <input
          className="text-input formula-input"
          aria-label={`Formula for ${field.name || "result"}`}
          spellCheck={false}
          placeholder="Revenue - Cost of goods sold"
          value={field.formula}
          onChange={(event) => onFormula(event.target.value)}
        />
      )}
      <label className="format-field">
        <span>Format</span>
        <select aria-label={`Format for ${field.name || "row"}`} value={field.format} onChange={(event) => onFormat(event.target.value as FieldFormat)}>
          {FORMATS.map((format) => (
            <option key={format.value} value={format.value}>
              {format.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="text-button" onClick={onRemove}>
        Remove
      </button>
      {error ? <p className="row-error">{error}</p> : null}
    </div>
  );
}
