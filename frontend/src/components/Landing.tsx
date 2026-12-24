import { useEffect, useState } from "react";
import { loadSample, loadSamples, type Sample } from "../samples";
import { STATIC_DEMO } from "../env";
import type { Analysis } from "../types";
import { dayLabel, monthLabel, rs } from "../format";
import { clearRecent, loadRecent } from "../storage";
import { useAuth } from "../auth";
import Dropzone from "./Dropzone";
import { Bolt, Clock, Shield, Sparkle, Upload } from "./Icons";

const STEPS = [
  { icon: Upload, title: "Upload", text: "Take a clear photo of the full bill, or use a scan." },
  { icon: Shield, title: "Verify", text: "Every line is read and matched against the totals printed on the bill." },
  { icon: Sparkle, title: "Understand", text: "See where your money goes and get 12 common questions answered." },
];

function Preview({ sample, open }: { sample: Sample; open: () => void }) {
  const [data, setData] = useState<Analysis>();
  useEffect(() => { loadSample(sample.slug).then(setData).catch(() => setData(undefined)); }, [sample.slug]);
  const points = data?.summary.series.filter(p => p.units != null).slice(-6) ?? [];
  const [costs, setCosts] = useState(false);
  const bill = data?.bill;
  const previous = data?.summary.units_last_month;
  const change = previous != null && sample.units != null ? sample.units - previous : null;
  const peak = Math.max(1, ...points.map(p => p.units ?? 0));
  return (
    <section className="preview" aria-label="Sample bill preview">
      <span className="preview-line"><span><Bolt /> {PROVIDER_NAME[sample.provider ?? ""] ?? sample.provider}</span><small>Sample &middot; {monthLabel(sample.bill_month)}</small></span>
      <span className="preview-line figures">
        <span>Total payable<strong>{rs(sample.payable)}</strong></span>
        <span>Due date<b>{dayLabel(data?.bill.due_date ?? null)}</b></span>
      </span>
      <div className="switcher" role="group" aria-label="Preview view">
        <button aria-pressed={!costs} onClick={() => setCosts(false)}>Usage</button>
        <button aria-pressed={costs} onClick={() => setCosts(true)}>Charges</button>
      </div>
      {costs ? <div className="cost-list">
        <span>Electricity charges<b>{rs(bill?.printed_total_charges)}</b></span>
        <span>Taxes and duties<b>{rs(bill?.printed_total_taxes)}</b></span>
        <span>Current bill<b>{rs(bill?.current_bill)}</b></span>
        <span>Previous balance<b>{rs(bill?.arrears)}</b></span>
      </div> : <div className="usage-panel">
      <span className="preview-line"><b>{sample.units} units</b>
        {change != null && <small>{change === 0 ? "Same as last month" : Math.abs(change) + (change < 0 ? " fewer" : " more") + " than last month"}</small>}
      </span>
      <span className="mini-chart">
        {points.map(p => <span key={p.month} title={monthLabel(p.month, true)}>
          {p.units}<i style={{ height: 65 * (p.units ?? 0) / peak }} />{monthLabel(p.month).slice(0,3)}
        </span>)}
      </span>
      </div>}
      <button className="preview-line preview-link" onClick={open}>View full breakdown <span aria-hidden="true">&rarr;</span></button>
    </section>
  );
}

const PROVIDER_NAME: Record<string, string> = { KE: "K-Electric" };

export default function Landing({ demo, onFile, onOpen, onMyBills, onSample }: { demo: boolean; onFile: (f: File) => void; onOpen: (d: Analysis) => void; onMyBills: () => void; onSample: (slug: string) => void }) {
  const { user } = useAuth();
  const [recent, setRecent] = useState(loadRecent);
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => { loadSamples().then(setSamples); }, []);

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><Shield /> K-Electric, IESCO, LESCO &amp; more</span>
          <h1>What's on your<br />electricity bill<span className="accent">?</span></h1>
          <p className="lede">Compare your usage with last month, separate electricity charges from taxes and check the printed total.</p>
          {demo ? <>
            <div className="hero-actions">
              {samples[0] && <button className="btn primary lg" onClick={() => onSample(samples[0].slug)}>Explore sample report &rarr;</button>}
              <a className="btn ghost lg" href="#samples">All samples</a>
            </div>
            {!STATIC_DEMO && <details className="setup-help"><summary>How do I upload my own bill?</summary>
              Add GEMINI_API_KEY to the project .env file, restart the server and refresh this page.
            </details>}
          </> : <>
            <Dropzone inputId="bill-picker" onFiles={([file]) => onFile(file)} title="Drop your bill here" hint="JPG, PNG, WebP or PDF up to 15 MB" />
            <p className="hint-line">Paste a screenshot with Ctrl + V or <a href="#samples">try a sample bill</a>.</p>
          </>}
        </div>

        {samples[0] && <Preview sample={samples[0]} open={() => onSample(samples[0].slug)} />}
      </section>

      {recent.length > 0 && (
        <section className="recent" aria-label="Recent bills">
          <div className="panel-head row">
            <h2 className="section-title"><Clock /> Recent bills on this device</h2>
            <span className="recent-links">
              {user && <button className="link" onClick={onMyBills}>All my saved bills</button>}
              <button className="link" onClick={() => { clearRecent(); setRecent([]); }}>Clear</button>
            </span>
          </div>
          <div className="recent-grid">
            {recent.map(({ data, savedAt }) => (
              <button key={data.image_hash} className="recent-card" onClick={() => onOpen(data)}>
                <span className="recent-top">
                  <span className="recent-provider">{PROVIDER_NAME[data.bill.provider ?? ""] ?? data.bill.provider ?? "Bill"}</span>
                  <span className="muted small">Opened {dayLabel(savedAt.slice(0, 10))}</span>
                </span>
                <span className="recent-month">{monthLabel(data.bill.bill_month, true)}</span>
                <span className="recent-amount">{rs(data.bill.payable_within_due_date)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {samples.length > 0 && (
        <section className="recent" id="samples" aria-label="Sample bills">
          <div className="panel-head row">
            <h2 className="section-title"><Sparkle /> Try a sample bill</h2>
            <span className="muted small">Real bill layouts, personal details removed</span>
          </div>
          <div className="recent-grid">
            {samples.map((s) => (
              <button key={s.slug} className="recent-card" onClick={() => onSample(s.slug)}>
                <span className="recent-top">
                  <span className="recent-provider">{PROVIDER_NAME[s.provider ?? ""] ?? s.provider}</span>
                  <span className="muted small">{s.units} units</span>
                </span>
                <span className="recent-month">{monthLabel(s.bill_month, true)}</span>
                <span className="recent-amount">{rs(s.payable)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="how" id="how">
        <h2>How it works</h2>
        <p className="section-lede">From a full-page photo to a line-by-line breakdown.</p>
        <ol className="steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <span className="step-icon"><Icon /></span>
              <p className="step-n">Step {i + 1}</p>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>


    </div>
  );
}
