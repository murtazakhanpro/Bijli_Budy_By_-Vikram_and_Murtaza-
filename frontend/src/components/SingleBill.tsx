import { useCallback, useEffect, useState } from "react";
import { analyzeBill } from "../api";
import type { Analysis } from "../types";
import { isPdf } from "../format";
import { saveRecent } from "../storage";
import { toast } from "../toast";
import { useAuth } from "../auth";
import { loadSample } from "../samples";
import { STATIC_DEMO } from "../env";
import Dropzone, { pickValid } from "./Dropzone";
import Landing from "./Landing";
import BillView from "./BillView";
import { Bolt, FileDoc, Refresh } from "./Icons";

interface Source { name: string; file: File | null; preview: string | null; pdf: boolean }

export default function SingleBill({ onMyBills, demo }: { demo: boolean; onMyBills: () => void }) {
  const { user, openAuth } = useAuth();
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { if (source?.preview) URL.revokeObjectURL(source.preview); }, [source]);

  const run = useCallback(async (f: File, useCache = true) => {
    const pdf = isPdf(f);
    setSource({ name: f.name, file: f, preview: pdf ? null : URL.createObjectURL(f), pdf });
    setResult(null);
    setError(null);
    setBusy(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const data = await analyzeBill(f, useCache);
      setResult(data);
      saveRecent(data);
      if (data.saved_id) toast("Saved to My bills");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  // Paste a screenshot of the bill (Ctrl + V) anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (busy || demo) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const files = pickValid(Array.from(e.clipboardData?.files ?? []));
      if (files.length) {
        e.preventDefault();
        const f = files[0];
        const named = f.name && f.name !== "image.png" ? f : new File([f], `pasted-bill-${Date.now()}.png`, { type: f.type });
        toast("Pasted image received");
        run(named);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [busy, run, demo]);

  const openSaved = (data: Analysis) => {
    setSource({ name: `Saved bill · ${data.bill_id}`, file: null, preview: null, pdf: false });
    setError(null);
    setResult(data);
    window.scrollTo({ top: 0 });
  };

  const openSample = async (slug: string) => {
    try {
      const data = await loadSample(slug);
      setSource({ name: `Sample bill · ${data.bill.provider === "KE" ? "K-Electric" : data.bill.provider ?? "Electricity"}`, file: null, preview: null, pdf: false });
      setError(null);
      setResult(data);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  if (!source) return <Landing demo={demo} onFile={(f) => run(f)} onOpen={openSaved} onMyBills={onMyBills} onSample={openSample} />;

  return (
    <div className="single">
      <div className="toolbar">
        <p className="file-name">{source.name}</p>
        <div className="toolbar-actions">
          {source.file && !busy && (
            <button className="btn ghost" onClick={() => source.file && run(source.file, false)}><Refresh /> Read again</button>
          )}
          {!demo && <Dropzone compact onFiles={([f]) => run(f)} title="" hint="" />}
        </div>
      </div>

      {busy && (
        <div className="reading card">
          <div className="scan">
            {source.preview ? <img src={source.preview} alt="Uploaded bill" /> : <div className="scan-doc"><FileDoc /><span>PDF bill</span></div>}
            <span className="scanline" aria-hidden="true" />
            <span className="charge-bolt" aria-hidden="true"><Bolt /></span>
          </div>
          <div>
            <p className="reading-title">Bijli Buddy is reading your bill…</p>
            <ol className="reading-steps">
              <li>Reading every charge, tax and meter reading</li>
              <li>Checking that everything adds up</li>
              <li>Preparing simple answers and money-saving tips</li>
            </ol>
            <p className="muted small">This usually takes 5 to 20 seconds. If something doesn't add up, we read the bill again automatically.</p>
          </div>
        </div>
      )}

      {error && (
        <div className="banner error">
          <span>{error}</span>
          {source.file && <button className="link" onClick={() => source.file && run(source.file, false)}>Try again</button>}
        </div>
      )}
      {result && source.file && !user && !STATIC_DEMO && (
        <div className="save-hint card">
          <span>Want to keep this bill and compare it with next month?</span>
          <button className="btn primary sm" onClick={() => openAuth("signup")}>Create a free account</button>
        </div>
      )}
      {result && <BillView chatEnabled={!demo} data={result} image={source.preview ?? undefined} isPdf={source.pdf} />}
    </div>
  );
}
