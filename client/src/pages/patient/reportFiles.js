export async function openReport(file) {
  if (!file || !file.size || file.size > 6 * 1024 * 1024) {
    throw new Error("Choose a nonempty file up to 6 MB.");
  }
  if (file.type === "application/pdf") {
    const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
    const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    GlobalWorkerOptions.workerSrc = workerUrl;
    const pdf = await getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    return { pdf, file, pages: pdf.numPages };
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PDF, JPG, PNG or WebP file.");
  }
  return { file, pages: 1 };
}

function asDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsDataURL(file);
  });
}

export async function readPage(report, number, forceImage) {
  if (!report.pdf) return { image: await asDataUrl(report.file) };
  const page = await report.pdf.getPage(number);
  try {
    if (!forceImage) {
      const { items } = await page.getTextContent();
      const text = items.filter(item => typeof item.str === "string")
        .map(item => item.str + (item.hasEOL ? "\n" : " ")).join("").trim();
      if (text) return { text };
    }
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1800 / Math.max(width, height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return { image: canvas.toDataURL("image/jpeg", 0.92) };
  } finally {
    page.cleanup();
  }
}
