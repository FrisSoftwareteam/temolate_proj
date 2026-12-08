import { useEffect, useState, type ReactNode } from "react";
import { AmountField } from "./components/AmountField";
import { Statement } from "./components/Statement";
import { SignIn } from "./components/SignIn";
import { SoftwareExpenses } from "./components/SoftwareExpenses";
import { Templates } from "./components/Templates";
import { clearSession, loadSession, saveSession, seatFor, type Role } from "./lib/auth";
import { calculate } from "./lib/calc";
import { money, multiple, percent } from "./lib/format";
import { readings } from "./lib/readings";
import { blankBooks, isBlank, isSample, sampleBooks } from "./lib/sample";
import { balanceRows, cashRows, profitRows } from "./lib/statements";
import { loadBooks, saveBooks } from "./lib/storage";
import { CURRENCIES, type Books, type CurrencyCode, type NumericKey } from "./lib/types";

type View = "overview" | "profit" | "balance" | "cash" | "software" | "templates";

const VIEWS: { id: View; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "profit", label: "Profit & loss" },
  { id: "balance", label: "Balance sheet" },
  { id: "cash", label: "Cash flow" },
  { id: "software", label: "Software" },
  { id: "templates", label: "Templates" },
];

export default function App() {
  const [books, setBooks] = useState<Books>(() => loadBooks());
  const [role, setRole] = useState<Role | null>(() => loadSession());
  const [view, setView] = useState<View>(() => (loadSession() === "supervisor" ? "software" : "overview"));

  useEffect(() => {
    saveBooks(books);
  }, [books]);

  function patch(partial: Partial<Books>) {
    setBooks((current) => ({ ...current, ...partial }));
  }

  function setAmount(key: NumericKey, value: number) {
    patch({ [key]: value });
  }

  function signIn(next: Role) {
    saveSession(next);
    setRole(next);
    setView(next === "supervisor" ? "software" : "overview");
  }

  function signOut() {
    clearSession();
    setRole(null);
  }

  if (!role) return <SignIn onSignIn={signIn} />;

  const activeView: View = role === "supervisor" ? "software" : view;
  const nav = role === "supervisor" ? [] : VIEWS;

  return (
    <div className="page">
      <header className="masthead">
        <div className={nav.length > 0 ? "mast-inner" : "mast-inner mast-quiet"}>
          <div className="mast-top">
            <div className="brand">
              <div className="mark" aria-hidden="true">
                PA
              </div>
              <div>
                <h1>Pro Account</h1>
                <p>
                  {role === "supervisor"
                    ? "Software expenses for the reporting period."
                    : "Working papers for one reporting period."}
                </p>
              </div>
            </div>
            <div className="mast-side">
              <div className="session">
                <span>{seatFor(role).title}</span>
                <button type="button" className="ghost" onClick={signOut}>
                  Sign out
                </button>
              </div>
            {activeView === "templates" || activeView === "software" ? null : (
            <div className="mast-controls">
              <label className="mast-field">
                <span>Entity</span>
                <input
                  aria-label="Entity"
                  value={books.company}
                  onChange={(event) => patch({ company: event.target.value })}
                />
              </label>
              <label className="mast-field mast-period">
                <span>Period</span>
                <input
                  aria-label="Period"
                  value={books.period}
                  onChange={(event) => patch({ period: event.target.value })}
                />
              </label>
              <label className="mast-field">
                <span>Currency</span>
                <select
                  aria-label="Currency"
                  title="Relabels the figures. It does not convert them."
                  value={books.currency}
                  onChange={(event) => patch({ currency: event.target.value as CurrencyCode })}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {currency.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="actions">
                <button type="button" className="ghost" onClick={() => setBooks(sampleBooks)}>
                  Sample books
                </button>
                <button type="button" className="ghost" onClick={() => setBooks(blankBooks(books))}>
                  Clear figures
                </button>
              </div>
            </div>
            )}
            </div>
          </div>
          {nav.length > 0 ? (
            <nav className="nav" aria-label="Statements">
              {nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={activeView === item.id ? "page" : undefined}
                  onClick={() => setView(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          ) : null}
        </div>
      </header>

      <main className="sheet">
        {activeView !== "templates" && activeView !== "software" && isSample(books) ? (
          <p className="sample-note">Sample books for Harland &amp; Co. are loaded. Replace any figure with your own.</p>
        ) : null}

        {activeView === "templates" ? (
          <Templates />
        ) : activeView === "software" ? (
          <SoftwareExpenses company={books.company} defaultCurrency={books.currency} />
        ) : activeView === "overview" ? (
          <Overview books={books} onOpen={setView} />
        ) : (
          <div className="workspace">
            <section className="panel">
              {activeView === "profit" ? <ProfitForm books={books} onAmount={setAmount} /> : null}
              {activeView === "balance" ? <BalanceForm books={books} onAmount={setAmount} /> : null}
              {activeView === "cash" ? <CashForm books={books} onAmount={setAmount} /> : null}
            </section>
            <div className="statement-wrap">
              {activeView === "profit" ? <ProfitStatement books={books} /> : null}
              {activeView === "balance" ? <BalanceStatement books={books} /> : null}
              {activeView === "cash" ? <CashStatement books={books} /> : null}
            </div>
          </div>
        )}

        <footer className="colophon">
          Pro Account calculates from the figures you enter. It does not file accounts or give financial advice.
          Changing the currency relabels the amounts. It does not convert them.
        </footer>
      </main>
    </div>
  );
}

function Overview({ books, onOpen }: { books: Books; onOpen: (view: View) => void }) {
  const result = calculate(books);
  const pack = readings(result);
  const quiet = isBlank(books);

  return (
    <div className="overview">
      <Status books={books} />
      <section className="kpis" aria-label="Key figures">
        <article className="kpi">
          <span>Net income</span>
          <strong data-figure="net-income">{money(result.netIncome, books.currency)}</strong>
        </article>
        <article className="kpi">
          <span>Gross margin</span>
          <strong data-figure="gross-margin">{percent(result.grossMargin)}</strong>
        </article>
        <article className="kpi">
          <span>Return on equity</span>
          <strong data-figure="roe">{percent(result.returnOnEquity)}</strong>
        </article>
        <article className="kpi">
          <span>Closing cash</span>
          <strong data-figure="closing-cash">{money(result.closingCash, books.currency)}</strong>
        </article>
      </section>

      {quiet ? (
        <div className="empty">
          <h2>No figures for this period yet.</h2>
          <p>Load the sample books, or start with revenue on the profit and loss.</p>
          <button type="button" className="solid" onClick={() => onOpen("profit")}>
            Enter profit &amp; loss
          </button>
        </div>
      ) : (
        <>
          <div className="split">
            <ProfitStatement books={books} />
            <BalanceStatement books={books} />
          </div>
          <CashStatement books={books} />
          <section className="readings" aria-label="Readings">
            {pack.map((reading) => (
              <article key={reading.label} className={`reading tone-${reading.tone}`}>
                <header>
                  <h3>{reading.label}</h3>
                  <em>{reading.tone === "quiet" ? "n/a" : reading.tone}</em>
                </header>
                <strong>{reading.value}</strong>
                <p>{reading.note}</p>
              </article>
            ))}
          </section>
          <BreakEven books={books} />
          <p className="method">
            Cost of goods sold is treated as variable. Operating expenses, depreciation, and interest are treated as
            fixed for the break-even revenue. Tax is charged only when profit before tax is positive. An increase in
            receivables or inventory uses cash. An increase in payables provides cash. Readings use simple thresholds
            and are not a credit opinion.
          </p>
        </>
      )}
    </div>
  );
}

function Status({ books }: { books: Books }) {
  const result = calculate(books);
  const sound = result.balanced && result.cashReconciled;
  return (
    <div className={sound ? "status ok" : "status warn"} role="status">
      <p>
        {result.balanced
          ? "Assets equal liabilities and equity."
          : `Out of balance by ${money(Math.abs(result.imbalance), books.currency)}. Assets should equal liabilities and equity.`}
      </p>
      <p>
        {result.cashReconciled
          ? "Closing cash agrees to the cash on the balance sheet."
          : `Closing cash differs from the balance sheet by ${money(Math.abs(result.cashGap), books.currency)}.`}
      </p>
    </div>
  );
}

function BreakEven({ books }: { books: Books }) {
  const result = calculate(books);
  return (
    <section className="breakeven">
      <div>
        <p className="kicker">Break-even</p>
        <h2>Revenue to cover the fixed costs</h2>
        <p>
          Fixed costs in this working paper are operating expenses, depreciation, and interest:{" "}
          {money(result.fixedCosts, books.currency)}.
        </p>
      </div>
      <div className="breakeven-figures">
        <strong data-figure="breakeven">
          {result.breakEvenRevenue == null ? "—" : money(result.breakEvenRevenue, books.currency)}
        </strong>
        <span>
          {result.breakEvenRevenue == null
            ? "Gross profit does not support a break-even. Direct costs are at or above revenue."
            : `Margin of safety ${percent(result.marginOfSafety)}`}
        </span>
      </div>
    </section>
  );
}

function ProfitForm({ books, onAmount }: FormProps) {
  return (
    <>
      <p className="panel-lead">Enter revenue and costs as positive amounts. The statement applies the sign.</p>
      <Group title="Trading">
        <AmountField label="Revenue" value={books.revenue} onChange={(value) => onAmount("revenue", value)} />
        <AmountField label="Cost of goods sold" value={books.cogs} onChange={(value) => onAmount("cogs", value)} />
      </Group>
      <Group title="Operating">
        <AmountField
          label="Operating expenses"
          value={books.opex}
          onChange={(value) => onAmount("opex", value)}
        />
        <AmountField
          label="Depreciation and amortisation"
          value={books.depreciation}
          onChange={(value) => onAmount("depreciation", value)}
        />
      </Group>
      <Group title="Below operating income">
        <AmountField label="Interest" value={books.interest} onChange={(value) => onAmount("interest", value)} />
        <AmountField
          label="Tax rate"
          suffix="%"
          value={books.taxRate}
          onChange={(value) => onAmount("taxRate", value)}
        />
      </Group>
    </>
  );
}

function BalanceForm({ books, onAmount }: FormProps) {
  return (
    <>
      <p className="panel-lead">Enter each balance as a positive amount.</p>
      <Group title="Current assets">
        <AmountField label="Cash" value={books.cash} onChange={(value) => onAmount("cash", value)} />
        <AmountField label="Receivables" value={books.receivables} onChange={(value) => onAmount("receivables", value)} />
        <AmountField label="Inventory" value={books.inventory} onChange={(value) => onAmount("inventory", value)} />
        <AmountField
          label="Other current assets"
          value={books.otherCurrentAssets}
          onChange={(value) => onAmount("otherCurrentAssets", value)}
        />
      </Group>
      <Group title="Non-current assets">
        <AmountField
          label="Property, plant and equipment"
          value={books.ppe}
          onChange={(value) => onAmount("ppe", value)}
        />
        <AmountField
          label="Other non-current assets"
          value={books.otherNonCurrentAssets}
          onChange={(value) => onAmount("otherNonCurrentAssets", value)}
        />
      </Group>
      <Group title="Current liabilities">
        <AmountField label="Payables" value={books.payables} onChange={(value) => onAmount("payables", value)} />
        <AmountField
          label="Short-term debt"
          value={books.shortTermDebt}
          onChange={(value) => onAmount("shortTermDebt", value)}
        />
        <AmountField
          label="Other current liabilities"
          value={books.otherCurrentLiabilities}
          onChange={(value) => onAmount("otherCurrentLiabilities", value)}
        />
      </Group>
      <Group title="Non-current liabilities">
        <AmountField
          label="Long-term debt"
          value={books.longTermDebt}
          onChange={(value) => onAmount("longTermDebt", value)}
        />
        <AmountField
          label="Other non-current liabilities"
          value={books.otherNonCurrentLiabilities}
          onChange={(value) => onAmount("otherNonCurrentLiabilities", value)}
        />
      </Group>
      <Group title="Equity">
        <AmountField
          label="Share capital"
          value={books.shareCapital}
          onChange={(value) => onAmount("shareCapital", value)}
        />
        <AmountField
          label="Retained earnings"
          value={books.retainedEarnings}
          onChange={(value) => onAmount("retainedEarnings", value)}
        />
      </Group>
    </>
  );
}

function CashForm({ books, onAmount }: FormProps) {
  return (
    <>
      <p className="panel-lead">
        Net income and depreciation come from the profit and loss. Enter movements and cash costs as positive amounts.
        Use a negative amount when the balance moved the other way.
      </p>
      <Group title="Opening position">
        <AmountField
          label="Opening cash"
          value={books.openingCash}
          onChange={(value) => onAmount("openingCash", value)}
        />
      </Group>
      <Group title="Working capital" hint="An increase in receivables or inventory uses cash. An increase in payables provides cash.">
        <AmountField
          label="Increase in receivables"
          value={books.changeReceivables}
          onChange={(value) => onAmount("changeReceivables", value)}
        />
        <AmountField
          label="Increase in inventory"
          value={books.changeInventory}
          onChange={(value) => onAmount("changeInventory", value)}
        />
        <AmountField
          label="Increase in payables"
          value={books.changePayables}
          onChange={(value) => onAmount("changePayables", value)}
        />
        <AmountField
          label="Other operating cash"
          value={books.otherOperating}
          onChange={(value) => onAmount("otherOperating", value)}
        />
      </Group>
      <Group title="Investing">
        <AmountField label="Capital expenditure" value={books.capex} onChange={(value) => onAmount("capex", value)} />
        <AmountField
          label="Proceeds from asset sales"
          value={books.assetSales}
          onChange={(value) => onAmount("assetSales", value)}
        />
      </Group>
      <Group title="Financing">
        <AmountField label="Debt issued" value={books.debtIssued} onChange={(value) => onAmount("debtIssued", value)} />
        <AmountField label="Debt repaid" value={books.debtRepaid} onChange={(value) => onAmount("debtRepaid", value)} />
        <AmountField
          label="Equity issued"
          value={books.equityIssued}
          onChange={(value) => onAmount("equityIssued", value)}
        />
        <AmountField label="Dividends" value={books.dividends} onChange={(value) => onAmount("dividends", value)} />
      </Group>
    </>
  );
}

type FormProps = {
  books: Books;
  onAmount: (key: NumericKey, value: number) => void;
};

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="group">
      <h3>{title}</h3>
      {hint ? <p className="group-hint">{hint}</p> : null}
      {children}
    </section>
  );
}

function ProfitStatement({ books }: { books: Books }) {
  const result = calculate(books);
  return (
    <Statement
      company={books.company}
      period={books.period}
      kicker="Statement"
      title="Profit and loss"
      currency={books.currency}
      rows={profitRows(books, result)}
      metrics={[
        { label: "Gross margin", value: percent(result.grossMargin) },
        { label: "EBITDA margin", value: percent(result.ebitdaMargin) },
        { label: "Operating margin", value: percent(result.operatingMargin) },
        { label: "Net margin", value: percent(result.netMargin) },
      ]}
      footnote="Income tax is the tax rate applied to profit before tax, and only when that profit is positive."
    />
  );
}

function BalanceStatement({ books }: { books: Books }) {
  const result = calculate(books);
  return (
    <Statement
      company={books.company}
      period={books.period}
      kicker="Statement"
      title="Balance sheet"
      currency={books.currency}
      rows={balanceRows(books, result)}
      metrics={[
        { label: "Current ratio", value: multiple(result.currentRatio) },
        { label: "Quick ratio", value: multiple(result.quickRatio) },
        { label: "Debt to equity", value: result.totalEquity <= 0 ? "—" : multiple(result.debtToEquity) },
        { label: "Return on assets", value: percent(result.returnOnAssets) },
      ]}
      footnote={
        result.balanced
          ? "The accounting equation holds. Profit does not roll into retained earnings; enter the closing balance yourself."
          : `Out of balance by ${money(Math.abs(result.imbalance), books.currency)}. Profit does not roll into retained earnings; enter the closing balance yourself.`
      }
    />
  );
}

function CashStatement({ books }: { books: Books }) {
  const result = calculate(books);
  return (
    <Statement
      company={books.company}
      period={books.period}
      kicker="Statement"
      title="Cash flow"
      currency={books.currency}
      rows={cashRows(books, result)}
      metrics={[
        { label: "Operations", value: money(result.operatingCash, books.currency) },
        { label: "Investing", value: money(result.investingCash, books.currency) },
        { label: "Financing", value: money(result.financingCash, books.currency) },
        { label: "Tie-out", value: result.cashReconciled ? "Agrees" : money(result.cashGap, books.currency) },
      ]}
      footnote="Depreciation is added back because it is not a cash cost. The tie-out compares closing cash with cash on the balance sheet."
    />
  );
}
