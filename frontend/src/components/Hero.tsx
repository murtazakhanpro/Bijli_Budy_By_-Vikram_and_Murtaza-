import { Check, Sparkle, Upload } from "./Icons";

interface Props {
  canUpload: boolean;
  onUpload: () => void;
  onSample: () => void;
}

const PROMISES = ["Checks every rupee", "Explains each charge simply", "Warns you before late fees"];

/** Animated welcome banner, in the same style as the README banner. */
export default function Hero({ canUpload, onUpload, onSample }: Props) {
  return (
    <section className="hero-banner" aria-labelledby="hero-title">
      <svg className="hero-lines" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
        <path className="wire" d="M0 70 C 250 30, 450 110, 700 60 S 1050 40, 1200 80" />
        <path className="wire flow" d="M0 70 C 250 30, 450 110, 700 60 S 1050 40, 1200 80" />
        <path className="wire" d="M0 110 C 300 90, 500 140, 800 105 S 1100 100, 1200 120" />
        <path className="wire flow slow" d="M0 110 C 300 90, 500 140, 800 105 S 1100 100, 1200 120" />
      </svg>

      <div className="hero-copy">
        <span className="hero-tag"><Sparkle /> Your friendly bill checker</span>
        <h1 id="hero-title">Bijli <span>Buddy</span></h1>
        <p className="hero-lede">
          Snap a photo of your electricity bill. We check that every number adds up and explain it in plain words.
        </p>
        <ul className="hero-promises">
          {PROMISES.map((p) => <li key={p}><Check /> {p}</li>)}
        </ul>
        <div className="hero-cta">
          {canUpload && <button className="btn primary lg" onClick={onUpload}><Upload /> Check my bill</button>}
          <button className={`btn lg ${canUpload ? "glass" : "primary"}`} onClick={onSample}>See a sample report</button>
        </div>
        <p className="hero-credit">Built with <span aria-label="love">♥</span> by <b>Vikram</b> &amp; <b>Murtaza</b></p>
      </div>

      <div className="hero-art" aria-hidden="true">
        <span className="ring r1" />
        <span className="ring r2" />
        <span className="ring r3" />
        <svg className="hero-bolt" viewBox="0 0 120 200">
          <defs>
            <linearGradient id="heroVolt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <path d="M78 4 L18 116 H60 L42 196 L108 74 H64 Z" fill="url(#heroVolt)" />
        </svg>
        <i className="spark s1" /><i className="spark s2" /><i className="spark s3" /><i className="spark s4" />
      </div>
    </section>
  );
}
