import type { CurrencyCode } from "../lib/types";
import type { StatementRow } from "../lib/statements";
import { money } from "../lib/format";

type Metric = {
  label: string;
  value: string;
};

type StatementProps = {
  company: string;
  period: string;
  kicker: string;
  title: string;
  currency: CurrencyCode;
  rows: StatementRow[];
  metrics?: Metric[];
  footnote?: string;
};

export function Statement({ company, period, kicker, title, currency, rows, metrics, footnote }: StatementProps) {
  return (
    <article className="statement">
      <header className="statement-head">
        <p className="kicker">{kicker}</p>
        <h2>{title}</h2>
        <p className="statement-meta">
          <span>{company || "Untitled entity"}</span>
          <span>{period || "Period not set"}</span>
        </p>
      </header>
      <table>
        <tbody>
          {rows.map((row, index) =>
            row.kind === "spacer" ? (
              <tr key={index} className="row-spacer">
                <td colSpan={2} />
              </tr>
            ) : (
              <tr key={`${row.label}-${index}`} className={`row-${row.kind}`}>
                <th scope="row">{row.label}</th>
                <td className={row.amount != null && row.amount < 0 ? "negative" : undefined}>
                  {row.amount == null ? "" : money(row.amount, currency)}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      {metrics && metrics.length > 0 ? (
        <dl className="metrics">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {footnote ? <p className="footnote">{footnote}</p> : null}
    </article>
  );
}
