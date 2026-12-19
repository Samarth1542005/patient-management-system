import { useEffect, useRef, useState } from "react";
import { FileText, ScanLine, UploadCloud, X } from "lucide-react";
import { localAi } from "../../api/localAi";
import LocalAnalysis, { AnalysisError } from "./LocalAnalysis";
import { openReport, readPage } from "./reportFiles";

import { ImageReview, ReportFindings } from "./ReportFindings";

export default function ReportAnalyzer() {
  const picker = useRef(null);
  const [report, setReport] = useState(null);
  const [page, setPage] = useState(1);
  const [image, setImage] = useState("");
  const [text, setText] = useState(null);
  const [checked, setChecked] = useState(false);
  const [review, setReview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => { report?.pdf?.destroy(); }, [report]);

  function edit(value) {
    if (value === null) setReview(null);
    setText(value);
    setChecked(false);
    setError("");
    setResult(null);
  }

  function clear() {
    setReport(null);
    setPage(1);
    setImage("");
    edit(null);
  }

  async function run(label, action) {
    if (busy) return;
    setBusy(label);
    setError("");
    setResult(null);
    try {
      await action();
    } catch (err) {
      setError(err.message || "Could not read the report. Try a different file.");
    } finally {
      setBusy("");
    }
  }

  function select(file) {
    if (!file) return;
    run("Opening file…", async () => {
      clear();
      setReport(await openReport(file));
    });
  }

  function loadPage(mode) {
    const visual = mode === "visual";
    run(visual ? "Analyzing visible features on this Mac…" : "Reading report text…", async () => {
      edit(null);
      setImage("");
      const source = await readPage(report, Number(page), mode !== "read");
      if (source.text) return edit(source.text);
      setImage(source.image);
      const [prefix, content] = source.image.split(",");
      const data = await localAi("analyze-report", {
        type: "image", mode: visual ? "visual" : "transcribe", mimeType: prefix.slice(5).split(";")[0], content,
      });
      if (visual) setReview(data.review);
      edit(data.transcription || "");
    });
  }

  function explain() {
    run("Explaining selected text…", async () => {
      setResult(await localAi("analyze-report", { type: "text", content: text }));
    });
  }

  const validPage = Number.isInteger(Number(page)) && Number(page) >= 1 && Number(page) <= report?.pages;
  const pageLabel = !report ? "Pasted report" : report.pdf ? `Page ${page} of ${report.pages}` : "Uploaded image";

  return (
    <LocalAnalysis title="Report analyzer" subtitle="Review a medical image or explain a written report">
      <section className="card" aria-busy={!!busy}>
        <h3>Choose an image or report</h3>
        <p className="ai-note">Check for normal or abnormal results using the report’s own ranges, flags or written conclusion. A tracing alone needs clinical review.</p>
        {!report ? <>
          <input hidden ref={picker} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={e => { select(e.target.files[0]); e.target.value = ""; }} />
          <button className="ai-drop" disabled={!!busy} onClick={() => picker.current.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); select(e.dataTransfer.files[0]); }}>
            <UploadCloud size={28} />
            <strong>Choose a file or drop it here</strong>
            <span className="ai-note">PDF, JPG, PNG or WebP · up to 6 MB</span>
          </button>
          {text === null
            ? <button className="btn btn-outline" disabled={!!busy} onClick={() => edit("")}>Paste report text</button>
            : <button className="btn btn-outline" disabled={!!busy} onClick={clear}>Clear text</button>}
        </> : <>
          <div className="ai-actions">
            <FileText size={18} /><strong>{report.file.name}</strong>
            <button className="btn btn-outline" disabled={!!busy} onClick={clear}><X size={15} />Remove</button>
          </div>
          {report.pdf && <div className="ai-actions">
            <label htmlFor="page">Page</label>
            <input id="page" type="number" min={1} max={report.pages} className="form-input ai-page"
              value={page} disabled={!!busy} onChange={e => { setPage(e.target.value); setImage(""); edit(null); }} />
            <span>of {report.pages}</span>
          </div>}
          <div className="ai-actions">
            <button className={report.pdf ? "btn btn-outline" : "btn btn-primary"} disabled={!!busy || !validPage} onClick={() => loadPage("visual")}>
              <ScanLine size={17} aria-hidden="true" />Analyze image
            </button>
            <button className={report.pdf ? "btn btn-primary" : "btn btn-outline"} disabled={!!busy || !validPage} onClick={() => loadPage("read")}>
              {report.pdf ? "Read selected page" : "Transcribe image"}
            </button>
            {report.pdf && <button className="btn btn-outline" disabled={!!busy || !validPage}
              onClick={() => loadPage("transcribe")}>Read as scan</button>}
          </div>
          {review && !result && <ImageReview review={review} pageLabel={pageLabel} draft={!!text?.trim()} />}
        </>}
        {busy && <p role="status">{busy}</p>}
        <AnalysisError message={error} />
        {image && <details open={!review && !result}><summary>Compare with original</summary>
          <img className="ai-preview" alt="Selected report page" src={image} />
        </details>}
        {text !== null && <>
          <label htmlFor="source">Written findings · {pageLabel}</label>
          <textarea id="source" className="form-input" rows={5} placeholder="Paste the written ECG impression or lab results here. Keep each test, value, unit and range on the same line." disabled={!!busy} value={text}
            onChange={e => edit(e.target.value)} />
          <p className="ai-note">{text.length} / 2,600 characters. {text.length > 2600
            ? "Shorten the selection before continuing. No text was automatically removed."
            : "Check for missing or misread text. Use one line per result and include the printed ranges."}</p>
          <label className="ai-check">
            <input type="checkbox" checked={checked} disabled={!!busy} onChange={e => { setChecked(e.target.checked); setResult(null); }} />
            I checked the text, values, units and reference ranges against the original.
          </label>
          <button className="btn btn-primary" onClick={explain}
            disabled={!!busy || !checked || !text.trim() || text.length > 2600}>Check results and explain findings</button>
        </>}
      </section>
      {result?.findings && <ReportFindings result={result} pageLabel={pageLabel} />}
    </LocalAnalysis>
  );
}
