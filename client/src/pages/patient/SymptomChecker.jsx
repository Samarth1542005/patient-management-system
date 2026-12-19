import { useState } from "react";
import { Activity, AlertCircle } from "lucide-react";
import { localAi } from "../../api/localAi";
import LocalAnalysis, { AnalysisError } from "./LocalAnalysis";

export default function SymptomChecker() {
  const [symptoms, setSymptoms] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function edit(value) {
    setSymptoms(value);
    setResult(null);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !symptoms.trim()) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await localAi("symptom-check", { symptoms }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <LocalAnalysis title="Symptom checker" subtitle="Prepare a short summary and questions for your appointment">
      <p className="ai-alert"><AlertCircle size={20} />If you think this could be an emergency, contact local emergency services now. Do not wait for a summary.</p>
      <form className="card" onSubmit={submit} aria-busy={busy}>
        <label htmlFor="symptoms">What have you noticed?</label>
        <textarea className="form-input" id="symptoms" rows={6} maxLength={1600} disabled={busy}
          placeholder="Describe what you feel, when it started and what makes it better or worse."
          value={symptoms} onChange={event => edit(event.target.value)} />
        <div className="ai-actions">
          <button className="btn btn-primary" disabled={busy || !symptoms.trim()}>
            <Activity size={17} />{busy ? "Preparing summary…" : "Prepare summary"}
          </button>
          <button className="btn btn-outline" type="button" disabled={busy || !symptoms} onClick={() => edit("")}>Clear</button>
          <span className="ai-note">{symptoms.length} / 1,600</span>
        </div>
        <AnalysisError message={error} />
      </form>
      {result && <section className="card" aria-live="polite">
        <h3>Summary for your visit</h3>
        <p>{result.summary}</p>
        {result.missingDetails.length > 0 && <>
          <h4>Details you could add</h4>
          <ul>{result.missingDetails.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </>}
        <h4>Questions for your clinician</h4>
        <ul>{result.questions.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </section>}
    </LocalAnalysis>
  );
}
