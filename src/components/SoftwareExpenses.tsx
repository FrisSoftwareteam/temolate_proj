import { useEffect, useMemo, useState } from "react";
import { AmountField } from "./AmountField";
import { money } from "../lib/format";
import {
  annualTotal,
  busiestMonth,
  columnTotals,
  createSoftware,
  isSampleSoftware,
  itemsForYear,
  MONTHS,
  rowTotal,
  type SoftwareBook,
  type SoftwareItem,
} from "../lib/software";
import { loadSoftware, saveSoftware } from "../lib/software-store";
import { CURRENCIES, type CurrencyCode } from "../lib/types";

type SoftwareExpensesProps = {
  company: string;
  defaultCurrency: CurrencyCode;
};

export function SoftwareExpenses({ company, defaultCurrency }: SoftwareExpensesProps) {
  const [book, setBook] = useState<SoftwareBook>(() => loadSoftware(defaultCurrency));
  const [yearText, setYearText] = useState(() => String(book.year));
  const [confirmClear, setConfirmClear] = useState(false);
  const items = itemsForYear(book);
  const totals = useMemo(() => columnTotals(items), [items]);
  const annual = useMemo(() => annualTotal(items), [items]);
  const busiest = useMemo(() => busiestMonth(items), [items]);
  const previous = book.byYear[String(book.year - 1)] ?? [];

  useEffect(() => {
    saveSoftware(book);
  }, [book]);

  useEffect(() => {
    setYearText(String(book.year));
  }, [book.year]);

  function setItems(next: SoftwareItem[] | ((items: SoftwareItem[]) => SoftwareItem[])) {
    setBook((current) => {
      const key = String(current.year);
      const list = current.byYear[key] ?? [];
      return {
        ...current,
        byYear: { ...current.byYear, [key]: typeof next === "function" ? next(list) : next },
      };
    });
    setConfirmClear(false);
  }

  function updateItem(id: string, patch: (item: SoftwareItem) => SoftwareItem) {
    setItems((list) => list.map((item) => (item.id === id ? patch(item) : item)));
  }

  function copyPreviousYear() {
    setItems(previous.map((item) => ({ ...item, id: crypto.randomUUID(), months: [...item.months] as SoftwareItem["months"] })));
  }

  return (
    <div className="software">
      <div className="template-head">
        <div>
          <p className="kicker">{company.trim() || "Entity"}</p>
          <h2>Software expenses</h2>
          <p className="panel-lead">
            Put each product on its own row and enter the charge for each month. The year total and the monthly totals
            add up as you type.
          </p>
        </div>
        <div className="template-actions">
          <label className="format-field">
            <span>Year</span>
            <input
              className="text-input year-input"
              aria-label="Year"
              inputMode="numeric"
              value={yearText}
              onChange={(event) => {
                const raw = event.target.value.replace(/\D/g, "").slice(0, 4);
                setYearText(raw);
                if (raw.length !== 4) return;
                setBook((current) => ({ ...current, year: Number(raw) }));
                setConfirmClear(false);
              }}
              onBlur={() => setYearText(String(book.year))}
            />
          </label>
          <label className="format-field">
            <span>Currency</span>
            <select
              aria-label="Software currency"
              value={book.currency}
              onChange={(event) =>
                setBook((current) => ({ ...current, currency: event.target.value as CurrencyCode }))
              }
            >
              {CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="solid" onClick={() => setItems((list) => [...list, createSoftware()])}>
            Add software
          </button>
        </div>
      </div>

      {isSampleSoftware(book) ? (
        <p className="sample-note">Sample software costs for 2026 are loaded. Replace any month with your own.</p>
      ) : null}

      <section className="kpis" aria-label="Software totals">
        <article className="kpi">
          <span>Annual spend</span>
          <strong data-figure="software-annual">{money(annual, book.currency)}</strong>
        </article>
        <article className="kpi">
          <span>Average month</span>
          <strong data-figure="software-average">{money(annual / 12, book.currency)}</strong>
        </article>
        <article className="kpi">
          <span>Busiest month</span>
          <strong data-figure="software-busiest">
            {busiest ? `${MONTHS[busiest.index].name}` : "—"}
          </strong>
          {busiest ? <em className="kpi-note">{money(busiest.amount, book.currency)}</em> : null}
        </article>
        <article className="kpi">
          <span>Products</span>
          <strong data-figure="software-count">{items.length}</strong>
        </article>
      </section>

      <article className="statement software-sheet">
        <header className="statement-head">
          <p className="kicker">Schedule</p>
          <h2>{book.year}</h2>
        </header>
        {items.length === 0 ? (
          <div className="software-empty">
            <p>No software for {book.year} yet.</p>
            <div className="template-actions">
              <button type="button" className="line" onClick={() => setItems([createSoftware()])}>
                Add software
              </button>
              {previous.length > 0 ? (
                <button type="button" className="line" onClick={copyPreviousYear}>
                  Copy {book.year - 1}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <>
          <div className="software-scroll">
            <table className="software-grid">
              <thead>
                <tr>
                  <th scope="col">Software</th>
                  {MONTHS.map((month) => (
                    <th key={month.short} scope="col" title={month.name}>
                      {month.short}
                    </th>
                  ))}
                  <th scope="col">Year</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <input
                        className="text-input"
                        aria-label="Software name"
                        value={item.name}
                        onChange={(event) => updateItem(item.id, (current) => ({ ...current, name: event.target.value }))}
                      />
                      <span className="row-actions">
                        <button
                          type="button"
                          className="text-button"
                          onClick={() =>
                            updateItem(item.id, (current) => ({
                              ...current,
                              months: MONTHS.map(() => current.months[0]) as SoftwareItem["months"],
                            }))
                          }
                        >
                          Fill year
                        </button>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setItems((list) => list.filter((current) => current.id !== item.id))}
                        >
                          Remove
                        </button>
                      </span>
                    </th>
                    {item.months.map((amount, index) => (
                      <td key={MONTHS[index].short}>
                        <AmountField
                          compact
                          label={`${item.name || "Software"} ${MONTHS[index].name}`}
                          value={amount}
                          onChange={(value) =>
                            updateItem(item.id, (current) => {
                              const months = [...current.months] as SoftwareItem["months"];
                              months[index] = value;
                              return { ...current, months };
                            })
                          }
                        />
                      </td>
                    ))}
                    <td className={rowTotal(item) < 0 ? "negative year-total" : "year-total"}>
                      {money(rowTotal(item), book.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">All software</th>
                  {totals.map((amount, index) => (
                    <td key={MONTHS[index].short} className={amount < 0 ? "negative" : undefined}>
                      {money(amount, book.currency)}
                    </td>
                  ))}
                  <td className={annual < 0 ? "negative" : undefined}>{money(annual, book.currency)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="software-cards">
            {items.map((item) => (
              <article className="software-card" key={item.id}>
                <input
                  className="text-input"
                  aria-label="Software name"
                  value={item.name}
                  onChange={(event) => updateItem(item.id, (current) => ({ ...current, name: event.target.value }))}
                />
                <span className="row-actions">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      updateItem(item.id, (current) => ({
                        ...current,
                        months: MONTHS.map(() => current.months[0]) as SoftwareItem["months"],
                      }))
                    }
                  >
                    Fill year
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setItems((list) => list.filter((current) => current.id !== item.id))}
                  >
                    Remove
                  </button>
                </span>
                <div className="month-grid">
                  {item.months.map((amount, index) => (
                    <label className="month-cell" key={MONTHS[index].short}>
                      <span>{MONTHS[index].short}</span>
                      <AmountField
                        compact
                        label={`${item.name || "Software"} ${MONTHS[index].name}`}
                        value={amount}
                        onChange={(value) =>
                          updateItem(item.id, (current) => {
                            const months = [...current.months] as SoftwareItem["months"];
                            months[index] = value;
                            return { ...current, months };
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <p className={rowTotal(item) < 0 ? "card-year negative" : "card-year"}>
                  <span>Year</span>
                  <strong>{money(rowTotal(item), book.currency)}</strong>
                </p>
              </article>
            ))}
            <article className="software-card software-card-total">
              <p className={annual < 0 ? "card-year negative" : "card-year"}>
                <span>All software</span>
                <strong>{money(annual, book.currency)}</strong>
              </p>
              <div className="month-grid">
                {totals.map((amount, index) => (
                  <p className="month-cell" key={MONTHS[index].short}>
                    <span>{MONTHS[index].short}</span>
                    <strong className={amount < 0 ? "month-total negative" : "month-total"}>
                      {money(amount, book.currency)}
                    </strong>
                  </p>
                ))}
              </div>
            </article>
          </div>
          </>
        )}
        <p className="footnote">
          Fill year copies that product’s January amount into the other eleven months. Changing the currency relabels
          the figures. It does not convert them.
        </p>
      </article>

      {items.length > 0 ? (
        <div className="editor-tools">
          {confirmClear ? (
            <span className="confirm-delete">
              Clear every month in {book.year}?
              <button type="button" className="line danger" onClick={() => setItems([])}>
                Clear {book.year}
              </button>
              <button type="button" className="line" onClick={() => setConfirmClear(false)}>
                Keep
              </button>
            </span>
          ) : (
            <button type="button" className="line danger" onClick={() => setConfirmClear(true)}>
              Clear {book.year}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
