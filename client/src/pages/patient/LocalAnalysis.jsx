import { ShieldCheck, AlertCircle } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import "./localAnalysis.css";

export default function LocalAnalysis({ title, subtitle, children }) {
  return (
    <PageWrapper title={title} subtitle={subtitle}>
      <div className="local-ai">
        <div className="ai-meta">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>MedGemma 2 E4B · Local processing</span>
          <span className="ai-tag">Research preview</span>
        </div>
        {children}
        <p className="ai-note">Use sample data without personal details. AI can make mistakes. Check the original information with a qualified clinician before making health decisions.</p>
      </div>
    </PageWrapper>
  );
}

export function AnalysisError({ message }) {
  if (!message) return null;
  return <p role="alert" className="ai-alert"><AlertCircle size={18} />{message}</p>;
}
