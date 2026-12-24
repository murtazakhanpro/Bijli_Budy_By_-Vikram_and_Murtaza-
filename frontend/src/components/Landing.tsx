import { useEffect, useState } from "react";
import { loadSample, loadSamples, type Sample } from "../samples";
import { STATIC_DEMO } from "../env";
import Dashboard from "./Dashboard";
import type { Analysis } from "../types";
import { dayLabel, monthLabel, rs } from "../format";
import { clearRecent, loadRecent } from "../storage";
import { useAuth } from "../auth";
import Dropzone from "./Dropzone";
import { Sparkle, Clock, Shield, Upload } from "./Icons";

const STEPS = [
  { icon: Upload, title: "Upload", text: "Take a clear photo of the full bill, or use a scan." },
  { icon: Shield, title: "Verify", text: "Every line is read and matched against the totals printed on the bill." },
  { icon: Sparkle, title: "Understand", text: "See where your money goes and get 12 common questions answered." },
];

const PROVIDER_NAME: Record<string, string> = { KE: "K-Electric" };

export default function Landing({ demo, onFile, onOpen, onMyBills, onSample }: { demo: boolean; onFile: (f: File) => void; onOpen: (d: Analysis) => void; onMyBills: () => void; onSample: (slug: string) => void }) {
  const { user } = useAuth();
  const [recent, setRecent] = useState(loadRecent);
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => { loadSamples().then(items => { setSamples(items); setFailed(!items.length); }); }, []);

  const [cost, setCost] = useState(false);
  const [selected, select] = useState(0);
  const [data, setData] = useState<Analysis>();
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const sample = samples[selected];
  useEffect(() => {
    if (!sample) return;
    let active = true;
    setFailed(false);
    loadSample(sample.slug).then(result => { if (active) setData(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [sample, retry]);

  return (
    <div className="landing">
      <div className="dash-heading">
        <div><h1>Dashboard</h1><p className="muted">Explore a sample electricity bill and check where your money goes.</p></div>
        {!demo && <button className="btn primary" onClick={() => document.getElementById("bill-picker")?.click()}><Upload /> Upload bill</button>}
        {demo && !STATIC_DEMO && <button className="btn ghost" onClick={() => document.getElementById("how")?.scrollIntoView()}>Upload setup</button>}
      </div>
      {failed ? <p role="alert">Could not load sample data. Refresh the page or choose another bill.</p> :
        data && sample && <Dashboard cost={cost} setCost={setCost} data={data} samples={samples} selected={selected}
          select={i => { if (i !== selected) { setData(undefined); select(i); } }}
          open={() => onSample(sample.slug)} />}
      {failed && samples.map((item, i) => <button key={item.slug} className="btn ghost" onClick={() => i === selected ? setRetry(n => n + 1) : select(i)}>{item.provider} {item.bill_month}</button>)}
      {!demo && <Dropzone inputId="bill-picker" onFiles={([file]) => onFile(file)} title="Drop your bill here" hint="JPG, PNG, WebP or PDF up to 15 MB. Paste a screenshot with Ctrl + V." />}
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

      <section className="how" id="how">
        <h2>How it works</h2>
        {demo && !STATIC_DEMO && <p className="setup-help">To enable uploads and chat, set GEMINI_API_KEY in the project .env file, restart the server and refresh this page.</p>}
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
