import { useEffect, useRef } from "react";

const labels = {
  normal: "Normal", high: "High", low: "Low", abnormal: "Abnormal", review: "Needs review",
};

function Status({ status }) {
  return <span className={`finding-status finding-${status}`}>{labels[status]}</span>;
}

export function ImageReview({ review, pageLabel, draft }) {
  const ecg = review.kind === "ECG tracing";
  return (
    <section className="ai-review" aria-live="polite">
      <p className="ai-note">{pageLabel} · Image review</p>
      <div className="ai-actions"><h3>{review.kind}</h3><Status status="review" /></div>
      {ecg && <>
        <p>An ECG records the heart’s electrical activity. Each lead shows it from a different angle, so the shapes can vary across rows. Repeating peaks alone cannot show whether the rhythm is normal.</p>
        {review.features.includes("Calibration marks") && <p>The calibration marks show the recording scale. They don’t indicate a heart problem.</p>}
      </>}
      <p>{draft
        ? "Check the written findings below against the original before continuing."
        : "No written conclusion was extracted. Paste the interpretation or impression below, or ask a clinician to review the original image."}</p>
      <details>
        <summary>What the model could see</summary>
        <ul>{review.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
        {review.leadLabels.length > 0 && <p><strong>Lead labels detected</strong> · {review.leadLabels.join(", ")}</p>}
        {review.limitations.length > 0 && <p><strong>Image limitations</strong> · {review.limitations.join(", ")}</p>}
      </details>
    </section>
  );
}

export function ReportFindings({ result, pageLabel }) {
  const panel = useRef(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "start" });
  }, [result]);
  const { counts, findings, unassessed, status } = result;
  const heading = {
    normal: "Normal for the reviewed findings",
    abnormal: "Abnormal findings reported",
    review: "More information needed",
  };
  return (
    <section ref={panel} className="card report-findings" aria-live="polite">
      <p className="ai-note">{pageLabel} · Reviewed text only</p>
      <div className="ai-actions"><Status status={status} /><h3>{heading[status]}</h3></div>
      <div className="ai-actions finding-counts">
        <span><strong>{counts.normal}</strong> normal</span>
        <span><strong>{counts.abnormal}</strong> flagged or outside range</span>
        <span><strong>{counts.review}</strong> need review</span>
      </div>
      {unassessed > 0 && <p className="ai-note">Lines left unassessed, including any headings or notes · {unassessed}</p>}
      <p className="ai-note">Statuses use the written conclusion, flags or ranges on this page. An out-of-range result alone does not establish illness. An in-range result cannot rule it out.</p>
      {findings.map(f => <article key={f.line}>
        <div className="ai-actions"><Status status={f.status} /><span className="ai-note">Line {f.line}</span></div>
        <blockquote>{f.source}</blockquote>
        <p>{f.reason}</p>
        {f.explanation && <p className="ai-note">{f.explanation}</p>}
      </article>)}
      <p className="ai-note">Ask your clinician how these findings fit your symptoms, medical history and previous results.</p>
    </section>
  );
}
