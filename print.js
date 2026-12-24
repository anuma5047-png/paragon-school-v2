export const DOC_CSS = `
@page { size: A4; margin: 10mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; background: #fff; }
.lh { display: flex; align-items: center; gap: 10px; border: 2px solid #14342a; border-radius: 8px; padding: 8px 12px; margin-bottom: 10px; }
.lh img { width: 54px; height: 54px; object-fit: contain; }
.lh h1 { margin: 0; font-size: 16pt; letter-spacing: .3px; }
.lh .ur { font-size: 11pt; margin: 2px 0 0; }
.lh p { margin: 2px 0 0; font-size: 9pt; }
h2.rt { font-size: 11pt; text-align: center; text-transform: uppercase; margin: 6px 0 8px; letter-spacing: .5px; }
h3.st { font-size: 10pt; margin: 12px 0 6px; border-bottom: 1px solid #999; padding-bottom: 3px; }
table { width: 100%; border-collapse: collapse; font-size: 9.5pt; }
th, td { border: 1px solid #9aa; padding: 4px 6px; text-align: left; vertical-align: top; }
th { background: #e8f0ec; font-weight: 700; }
.tot td { font-weight: 700; background: #f3f6f4; }
.cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5mm; }
.cards.three { grid-template-columns: repeat(3, 1fr); }
.qcard { border: 1px solid #14342a; border-radius: 3mm; padding: 3mm; text-align: center; page-break-inside: avoid; }
.qcard img { width: 32mm; height: 32mm; }
.qcard .nm { font-size: 9pt; font-weight: 700; margin-top: 1mm; }
.qcard .mt { font-size: 7.5pt; color: #444; }
.small { font-size: 8pt; color: #444; }
.foot { margin-top: 14px; display: flex; justify-content: space-between; font-size: 9pt; }
.sig { margin-top: 22px; display: flex; justify-content: space-between; font-size: 9pt; }
.sig div { border-top: 1px solid #333; padding-top: 3px; width: 42%; text-align: center; }
.box { border: 1px solid #9aa; border-radius: 4px; padding: 6px 8px; font-size: 9.5pt; margin-bottom: 6px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; font-size: 9.5pt; }
`;

export function letterhead(school, reportTitle, logoUrl) {
  return `<div class="lh">
    ${logoUrl ? `<img src="${logoUrl}" alt="logo" />` : ""}
    <div style="flex:1">
      <h1>${escapeHtml(school.name)}</h1>
      ${school.urdu ? `<p class="ur">${escapeHtml(school.urdu)}</p>` : ""}
      <p>Principal: ${escapeHtml(school.principal)} • ${escapeHtml(school.phone)} • ${escapeHtml(school.location)}</p>
    </div>
    <div style="text-align:right;font-size:9pt">
      <strong>${escapeHtml(reportTitle)}</strong><br/>
      ${new Date().toLocaleDateString("en-GB")}
    </div>
  </div>`;
}

export function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function printHtml(html, title = "Report") {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("title", title);
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${DOC_CSS}</style></head><body>${html}</body></html>`);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn(e);
    }
    setTimeout(() => iframe.remove(), 60000);
  }, 400);
}

async function toCanvas(node) {
  const mod = await import("html2canvas");
  const html2canvas = mod.default || mod;
  return html2canvas(node, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function saveJpg(node, filename) {
  const canvas = await toCanvas(node);
  downloadDataUrl(canvas.toDataURL("image/jpeg", 0.95), filename);
}

export async function savePdf(node, filename) {
  const canvas = await toCanvas(node);
  const mod = await import("jspdf");
  const JsPDF = mod.jsPDF || mod.default;
  const pdf = new JsPDF({ unit: "mm", format: "a4" });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const img = canvas.toDataURL("image/jpeg", 0.95);
  const ih = (canvas.height * pw) / canvas.width;
  pdf.addImage(img, "JPEG", 0, 0, pw, ih);
  let left = ih - ph;
  let y = 0;
  while (left > 0) {
    y -= ph;
    pdf.addPage();
    pdf.addImage(img, "JPEG", 0, y, pw, ih);
    left -= ph;
  }
  pdf.save(filename);
}

export async function shareImage(node, filename) {
  const canvas = await toCanvas(node);
  const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.95));
  if (!blob) return "failed";
  const file = new File([blob], filename, { type: "image/jpeg" });
  if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: filename });
    return "shared";
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.open("https://wa.me/?text=" + encodeURIComponent("School report downloaded: " + filename), "_blank");
  return "downloaded";
}