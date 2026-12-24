import { useEffect, useRef, useState } from "react";
import { loadSample, loadSamples, type Sample } from "../samples";
import { STATIC_DEMO } from "../env";
import type { Analysis } from "../types";
import { dayLabel, monthLabel, rs } from "../format";
import { clearRecent, loadRecent } from "../storage";
import { useAuth } from "../auth";
import Dropzone, { ACCEPT, pickValid } from "./Dropzone";
import { Bolt, Clock, Shield, Sparkle, Upload } from "./Icons";

const PROVIDERS = [
  { name: "K-Electric", region: "Karachi", tone: "ke" },
  { name: "IESCO", region: "Islamabad and Rawalpindi", tone: "iesco" },
  { name: "LESCO", region: "Lahore", tone: "lesco" },
];

const STEPS = [
  { icon: Upload, title: "Upload", text: "Take a clear photo of the full bill, or use a scan." },
  { icon: Shield, title: "Verify", text: "Every line is read and matched against the totals printed on the bill." },
  { icon: Sparkle, title: "Understand", text: "See where your money goes and get 12 common questions answered." },
];

function Preview({ sample, open }: { sample: Sample; open: () => void }) {
  const [data, setData] = useState<Analysis>();
  useEffect(() => { loadSample(sample.slug).then(setData).catch(() => setData(undefined)); }, [sample.slug]);
  const points = data?.summary.series.filter(p => p.units != null).slice(-6) ?? [];
  const peak = Math.max(1, ...points.map(p => p.units ?? 0));
  return (
    <button className="preview" onClick={open}>
      <span className="preview-line"><span><Bolt /> {PROVIDER_NAME[sample.provider ?? ""] ?? sample.provider}</span><small>Sample bill</small></span>
      <span className="preview-line figures">
        <span>Total payable<strong>{rs(sample.payable)}</strong></span>
        <span>Due date<b>{dayLabel(data?.bill.due_date ?? null)}</b></span>
      </span>
      <span className="preview-line">Monthly usage<b>{sample.units} units</b></span>
      <span className="mini-chart">
        {points.map(p => <span key={p.month} title={monthLabel(p.month, true)}>
          {p.units}<i style={{ height: 65 * (p.units ?? 0) / peak }} />{monthLabel(p.month).slice(0,3)}
        </span>)}
      </span>
      <span className="preview-line preview-link">View full breakdown <span aria-hidden="true">?</span></span>
    </button>
  );
}

const PROVIDER_NAME: Record<string, string> = { KE: "K-Electric" };

export default function Landing({ onFile, onOpen, onMyBills, onSample }: { onFile: (f: File) => void; onOpen: (d: Analysis) => void; onMyBills: () => void; onSample: (slug: string) => void }) {
  const { user } = useAuth();
  const picker = useRef<HTMLInputElement>(null);
  const upload = () => picker.current?.click();
  const [recent, setRecent] = useState(loadRecent);
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => { loadSamples().then(setSamples); }, []);

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><Shield /> Pakistani electricity bills</span>
          <h1>Understand your<br />electricity bill<span className="accent">.</span></h1>
          <p className="lede">See how much you paid for electricity, where taxes and adjustments come in, and whether the charges add up.</p>
          <div className="hero-actions">
            {STATIC_DEMO && samples[0] ? (
              <button className="btn primary lg" onClick={() => onSample(samples[0].slug)}>See a sample bill</button>
            ) : (
              <button className="btn primary lg" onClick={upload}><Upload /> Upload a bill</button>
            )}
            <a className="btn ghost lg" href="#samples">Try a sample</a>
          </div>
          <p className="hint-line">JPG, PNG, WebP or PDF up to 15 MB ? Paste with Ctrl + V</p>
          <input
            id="bill-picker" ref={picker}
            type="file"
            accept={ACCEPT}
            hidden
            onChange={(e) => { const [f] = pickValid(e.target.files); if (f) onFile(f); e.target.value = ""; }}
          />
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

      <section className="providers" aria-label="Supported providers">
        {PROVIDERS.map((p) => (
          <button key={p.name} className="provider-card" onClick={upload}>
            <span className={`provider-logo ${p.tone}`}><Bolt /></span>
            <span className="provider-text">
              <span className="provider-name">{p.name}</span>
              <span className="provider-region">{p.region}</span>
            </span>
            <span className="provider-cta">Analyze</span>
          </button>
        ))}
      </section>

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

      <section className="upload-band">
        <Dropzone
          onFiles={([f]) => onFile(f)}
          title="Drop your bill here"
          hint="PNG, JPG, WEBP or PDF up to 15 MB. A straight, well-lit photo of the full page works best."
        />
      </section>
    </div>
  );
}
