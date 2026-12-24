import { useRef, useState } from "react";
import { X, Printer, FileDown, Image as ImageIcon, Send, Loader2 } from "lucide-react";
import { DOC_CSS, printHtml, savePdf, saveJpg, shareImage } from "@/lib/print";

export default function PrintPreview({ open, onClose, title = "Report", html = "", filename = "report" }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState("");

  if (!open) return null;

  const run = async (kind) => {
    try {
      setBusy(kind);
      if (kind === "pdf") await savePdf(ref.current, `${filename}.pdf`);
      if (kind === "jpg") await saveJpg(ref.current, `${filename}.jpg`);
      if (kind === "share") await shareImage(ref.current, `${filename}.jpg`);
    } catch (e) {
      alert("Save nahi hua: " + e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col" style={{ background: "rgba(0,0,0,0.65)" }}>
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col bg-surface">
        <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: "var(--c-line)" }}>
          <p className="flex-1 truncate text-sm font-black">{title}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-lg bg-black/5">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-2" style={{ background: "#d8dbe4" }}>
          <div
            ref={ref}
            className="mx-auto w-full max-w-[720px] bg-white p-4 text-black"
            dangerouslySetInnerHTML={{ __html: `<style>${DOC_CSS}</style>${html}` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 border-t p-2 sm:grid-cols-4" style={{ borderColor: "var(--c-line)", paddingBottom: "calc(8px + env(safe-area-inset-bottom))" }}>
          <button type="button" className="btn btn-brand" onClick={() => printHtml(html, title)}>
            <Printer size={17} /> Print
          </button>
          <button type="button" className="btn btn-soft" disabled={!!busy} onClick={() => run("pdf")}>
            {busy === "pdf" ? <Loader2 size={17} className="animate-spin" /> : <FileDown size={17} />} PDF
          </button>
          <button type="button" className="btn btn-soft" disabled={!!busy} onClick={() => run("jpg")}>
            {busy === "jpg" ? <Loader2 size={17} className="animate-spin" /> : <ImageIcon size={17} />} JPG
          </button>
          <button type="button" className="btn btn-accent" disabled={!!busy} onClick={() => run("share")}>
            {busy === "share" ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}