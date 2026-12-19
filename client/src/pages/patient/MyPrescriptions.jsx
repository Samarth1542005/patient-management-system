import MedicineList from "../../components/shared/MedicineList";
import { useState, useEffect } from "react";
import { FileText, Download } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getMyPrescriptions } from "../../api/prescriptions";
import { formatDateTime } from "../../lib/utils";

const downloadPrescriptionPDF = async (presc) => {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // ── Header ──────────────────────────────────────
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 40, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("MediCare", 20, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Patient Management System", 20, 27);
  doc.text("Prescription Report", pageWidth - 20, 27, { align: "right" });

  y = 55;

  // ── Prescription Info ────────────────────────────
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(presc.diagnosis, 20, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Date: ${formatDateTime(presc.createdAt)}`, 20, y);
  y += 7;

  // ── Doctor Info ──────────────────────────────────
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, y, pageWidth - 30, 28, 3, 3, "F");

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Prescribed by", 22, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text(presc.doctor?.name || "Doctor", 22, y + 18);

  if (presc.doctor?.specialization) {
    doc.setTextColor(100, 116, 139);
    doc.text(presc.doctor.specialization, 22, y + 25);
  }

  y += 38;

  // ── Notes ────────────────────────────────────────
  if (presc.notes) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Doctor's Notes", 20, y);
    y += 7;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    const noteLines = doc.splitTextToSize(presc.notes, pageWidth - 40);
    doc.text(noteLines, 20, y);
    y += noteLines.length * 6 + 8;
  }

  // ── Divider ──────────────────────────────────────
  doc.setDrawColor(226, 232, 240);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;

  // ── Medicines Header ─────────────────────────────
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`Medicines (${presc.medicines?.length || 0})`, 20, y);
  y += 10;

  // ── Medicine Table Header ────────────────────────
  doc.setFillColor(37, 99, 235);
  doc.rect(15, y, pageWidth - 30, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Medicine", 22, y + 7);
  doc.text("Dosage", 90, y + 7);
  doc.text("Frequency", 125, y + 7);
  doc.text("Duration", 165, y + 7);
  y += 10;

  // ── Medicine Rows ────────────────────────────────
  presc.medicines?.forEach((med, index) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    const rowBg = index % 2 === 0 ? [248, 250, 252] : [255, 255, 255];
    doc.setFillColor(...rowBg);
    doc.rect(15, y, pageWidth - 30, 12, "F");

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(med.name, 22, y + 8);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(37, 99, 235);
    doc.text(med.dosage || "-", 90, y + 8);

    doc.setTextColor(100, 116, 139);
    doc.text(med.frequency || "-", 125, y + 8);
    doc.text(med.duration || "-", 165, y + 8);

    if (med.instructions) {
      y += 12;
      doc.setFillColor(...rowBg);
      doc.rect(15, y, pageWidth - 30, 8, "F");
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      doc.text(`  Instructions: ${med.instructions}`, 22, y + 5);
    }

    y += 12;
  });

  // ── Footer ───────────────────────────────────────
  y += 10;
  doc.setDrawColor(226, 232, 240);
  doc.line(20, y, pageWidth - 20, y);
  y += 8;

  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(148, 163, 184);
  doc.text("This prescription was generated digitally by MediCare.", 20, y);
  doc.text("Please consult your doctor before making any changes.", 20, y + 5);
  doc.text(`Generated on: ${new Date().toLocaleDateString("en-IN")}`, pageWidth - 20, y, { align: "right" });

  // ── Save ─────────────────────────────────────────
  doc.save(`prescription-${presc.diagnosis.replace(/\s+/g, "-").toLowerCase()}.pdf`);
};

export default function MyPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const res = await getMyPrescriptions();
        setPrescriptions(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPrescriptions();
  }, []);

  if (loading) {
    return (
      <PageWrapper title="Prescriptions">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "16rem" }}>
          <div style={{
            width: "32px", height: "32px",
            border: "3px solid var(--color-primary)", borderTopColor: "transparent",
            borderRadius: "50%", animation: "spin 0.8s linear infinite",
          }} />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title="Prescriptions" subtitle="All your prescriptions from doctors">
      {prescriptions.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon"><FileText size={22} /></div>
          <h3>No prescriptions yet</h3>
          <p>Your prescriptions will appear here</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {prescriptions.map((presc) => (
            <div key={presc.id} className="card" style={{
              overflow: "hidden",
            }}>
              {/* Header */}
              <div style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid var(--color-border-light)",
                display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px",
              }}>
                <div>
                  <p style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "1rem" }}>{presc.diagnosis}</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                    {presc.doctor?.name}
                    {presc.doctor?.specialization && ` — ${presc.doctor.specialization}`}
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <p style={{ fontSize: "0.7rem", color: "var(--color-text-muted)" }}>
                    {formatDateTime(presc.createdAt)}
                  </p>
                  <button
                    onClick={() => downloadPrescriptionPDF(presc)} className="btn btn-outline" aria-label="Download prescription PDF"
                  >
                    <Download size={13} />
                    PDF
                  </button>
                </div>
              </div>

              {/* Notes */}
              {presc.notes && (
                <div style={{
                  padding: "0.875rem 1.5rem",
                  borderBottom: "1px solid var(--color-border-light)",
                  background: "var(--color-bg-subtle)",
                }}>
                  <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", fontStyle: "italic" }}>{presc.notes}</p>
                </div>
              )}

              {/* Medicines */}
              <div style={{ padding: "1rem 1.5rem" }}>
                <p style={{
                  fontSize: "0.65rem", fontWeight: "700",
                  color: "var(--color-text-muted)", textTransform: "uppercase",
                  letterSpacing: "0.08em", marginBottom: "0.75rem",
                }}>
                  Medicines ({presc.medicines?.length})
                </p>
                <MedicineList medicines={presc.medicines} />
              </div>
            </div>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}