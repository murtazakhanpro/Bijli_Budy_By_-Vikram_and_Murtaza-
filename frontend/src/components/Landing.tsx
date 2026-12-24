import { useEffect, useState } from "react";
import { loadSample, loadSamples, type Sample } from "../samples";
import { STATIC_DEMO } from "../env";
import Dashboard from "./Dashboard";
import type { Analysis } from "../types";
import { dayLabel, monthLabel, rs } from "../format";
import { clearRecent, loadRecent } from "../storage";
import { useAuth } from "../auth";
import Dropzone from "./Dropzone";
import Hero from "./Hero";
import { Sparkle, Clock, Shield, Upload } from "./Icons";

const STEPS = [
  { icon: Upload, title: "Snap your bill", text: "Take a clear photo of the whole bill, or upload a screenshot or PDF." },
  { icon: Shield, title: "We double-check it", text: "Every charge and tax is read and matched against the totals printed on your bill." },
  { icon: Sparkle, title: "Understand it", text: "See where your money goes, how this month compares and what to expect next month." },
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
      <Hero canUpload={!demo} onUpload={() => document.getElementById("bill-picker")?.click()}
        onSample={() => sample ? onSample(sample.slug) : document.getElementById("sample-board")?.scrollIntoView()} />
      {!demo && <Dropzone inputId="bill-picker" onFiles={([file]) => onFile(file)} title="Drop your bill here" hint="A clear photo, screenshot or PDF of the full bill works best. You can also paste a screenshot with Ctrl + V." />}
      <div className="dash-heading" id="sample-board">
        <div><h2>See how it works with a sample bill</h2><p className="muted">Pick a bill on the right. Tap any box to open the full, easy-to-read report.</p></div>
        {demo && !STATIC_DEMO && <button className="btn ghost" onClick={() => document.getElementById("how")?.scrollIntoView()}>How to check my own bill</button>}
      </div>
      {failed ? <p role="alert">Could not load sample data. Refresh the page or choose another bill.</p> :
        data && sample && <Dashboard cost={cost} setCost={setCost} data={data} samples={samples} selected={selected}
          select={i => { if (i !== selected) { setData(undefined); select(i); } }}
          open={() => onSample(sample.slug)} />}
      {failed && samples.map((item, i) => <button key={item.slug} className="btn ghost" onClick={() => i === selected ? setRetry(n => n + 1) : select(i)}>{item.provider} {item.bill_month}</button>)}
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
        <h2>How Bijli Buddy works</h2>
        {demo && !STATIC_DEMO && <p className="setup-help">To enable uploads and chat, set GEMINI_API_KEY in the project .env file, restart the server and refresh this page.</p>}
        <p className="section-lede">Three simple steps. No accounting knowledge needed.</p>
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
