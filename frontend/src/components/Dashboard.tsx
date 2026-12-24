
import { dayLabel, monthLabel, num, rs } from "../format";
import type { Analysis } from "../types";
import type { Sample } from "../samples";
import { Bolt, Shield, Calendar, Receipt } from "./Icons";

interface Props {
  cost: boolean;
  setCost: (value: boolean) => void;
  data: Analysis;
  samples: Sample[];
  selected: number;
  select: (index: number) => void;
  open: () => void;
}

export default function Dashboard({ cost, setCost, data, samples, selected, select, open }: Props) {
  const { bill, summary } = data;

  const points = summary.series.filter(p => (cost ? p.bill_amount : p.units) != null).slice(-7);
  const values = points.map(p => (cost ? p.bill_amount : p.units) ?? 0);
  const peak = Math.max(1, ...values.map(Math.abs));
  const checks = data.checks.filter(c => c.status !== "skip");
  const passed = checks.filter(c => c.status === "pass").length;
  const percent = checks.length ? Math.round(100 * passed / checks.length) : 0;
  const total = (items: typeof bill.charges) => items.length ? items.reduce((sum, row) => sum + row.amount, 0) : null;
  const difference = bill.units_consumed != null && summary.units_last_month != null
    ? bill.units_consumed - summary.units_last_month : null;
  const metrics = [
    ["Total payable", rs(bill.payable_within_due_date), monthLabel(bill.bill_month, true)],
    ["Electricity used (units)", num(bill.units_consumed), difference == null ? "This month" : difference === 0 ? "Same as last month" : num(Math.abs(difference)) + (difference < 0 ? " fewer than last month" : " more than last month")],
    ["Electricity cost", rs(bill.printed_total_charges ?? total(bill.charges)), "Before taxes"],
    ["Taxes added", rs(bill.printed_total_taxes ?? total(bill.taxes)), bill.taxes.length === 1 ? "1 government tax" : bill.taxes.length + " government taxes"]
  ];
  return <div className="board">
    {metrics.map(([title, value, note]) => <button className="tile metric" key={title} onClick={open}>
      <span>{title}<i aria-hidden="true">&#8599;</i></span><strong>{value}</strong><small>{note}</small>
    </button>)}
    <section className="tile history-tile">
      <div className="tile-head"><h2>Your last few months</h2>
        <div className="plot-toggle">{["Units","Cost"].map((label,i) =>
          <button key={label} aria-pressed={cost === Boolean(i)} onClick={() => setCost(Boolean(i))}>{label}</button>)}</div>
      </div>
      <div className="columns">{points.map((p,i) => <div key={p.month} title={monthLabel(p.month,true) + " / " + (cost ? rs(values[i]) : num(values[i]) + " units")}>
        <small>{cost ? rs(values[i],0) : num(values[i])}</small>
        <i style={{height: Math.max(3, Math.abs(values[i]) / peak * 103)}} />
        {monthLabel(p.month).slice(0,3)}
      </div>)}</div>
    </section>
    <section className="tile due-tile">
      <h2><Calendar /> Pay by</h2><strong>{dayLabel(bill.due_date)}</strong>
      <p>If you pay late</p><b>{rs(bill.payable_after_due_date)}</b>
      <button className="btn primary" onClick={open}>Open full report &rarr;</button>
    </section>
    <section className="tile bills-list">
      <h2>Try a sample bill</h2>
      {samples.map((s,i) => <button key={s.slug} aria-pressed={i===selected} onClick={() => select(i)}>
        <Bolt /><span>{s.provider === "KE" ? "K-Electric" : s.provider}<small>{monthLabel(s.bill_month,true)}</small></span>
      </button>)}
    </section>
    <section className="tile breakdown">
      <h2><Receipt /> What you are paying for</h2>
      {([["This month's bill",bill.current_bill],["Left over from before",bill.arrears],["Other adjustments",bill.other_adjustments],["Total to pay",bill.payable_within_due_date]] as const).map(([label,value]) =>
        <div key={label}><span>{label}</span><b>{rs(value)}</b></div>)}
    </section>
    <section className="tile audit">
      <h2><Shield /> Do the numbers add up?</h2>
      <div className="meter">
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <path d="M15 96 A85 85 0 0 1 185 96" />
          {passed > 0 && <path d="M15 96 A85 85 0 0 1 185 96" pathLength="100" strokeDasharray={percent + " 100"} />}
        </svg>
        <strong>{checks.length ? percent + "%" : "N/A"}</strong>
      </div>
      <p>{checks.length && passed === checks.length ? `Yes! All ${checks.length} checks passed` : `${passed} of ${checks.length} checks passed`}</p>
    </section>
    <section className="tile rate-tile">
      <h2>Price per unit</h2><strong>{rs(summary.average_cost_per_unit,2)}</strong>
      <small>What 1 unit cost you this month</small>
    </section>
  </div>;
}
