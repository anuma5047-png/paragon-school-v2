import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, QrCode, Camera } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import { useStore, students, staff, update, prettyDate, todayISO } from "@/lib/store";
import { qrDataUrl } from "@/lib/qr";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/id-cards")({
  head: () => ({ meta: [{ title: "QR ID Cards — Paragon Public High School" }] }),
  component: CardsPage,
});

function CardsPage() {
  const s = useStore();
  const [group, setGroup] = useState("STUDENT");
  const [klass, setKlass] = useState("ALL");
  const [q, setQ] = useState("");
  const [cards, setCards] = useState([]);
  const [print, setPrint] = useState(null);

  let base = group === "STUDENT" ? students(s) : group === "STAFF" ? staff(s) : s.members;
  if (klass !== "ALL") base = base.filter((m) => m.klass === klass);
  if (q) base = base.filter((m) => `${m.id} ${m.name}`.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    setCards(base.map((m) => ({ ...m, qr: qrDataUrl(m.id, 5) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.members, group, klass, q]);

  const cardHtml = (m) => `<div class="qcard">
      <div style="font-size:9pt;font-weight:700">${escapeHtml(s.school.name)}</div>
      <img src="${m.qr}" alt="qr" />
      <div class="nm">${escapeHtml(m.name)}</div>
      <div class="mt">${escapeHtml(m.id)} • ${escapeHtml(m.klass)}</div>
      <div class="mt">${escapeHtml(m.father)}</div>
    </div>`;

  const printCards = (list, three = true) =>
    setPrint({
      title: "QR ID Cards",
      filename: "id-cards",
      html: `${letterhead(s.school, "QR ID Cards", s.school.logo)}
        <h2 class="rt">${group === "STUDENT" ? "Student" : "Staff"} QR Cards</h2>
        <div class="cards ${three ? "three" : ""}">${list.map(cardHtml).join("")}</div>`,
    });

  const printQrWithDetail = (m) =>
    setPrint({
      title: "QR + Detail",
      filename: `qr-detail-${m.id}`,
      html: `${letterhead(s.school, "Student Detail", s.school.logo)}
        <h2 class="rt">QR + Detail</h2>
        <div style="display:flex;gap:10mm;align-items:flex-start">
          <div class="qcard" style="width:52mm"><img src="${m.qr}" style="width:44mm;height:44mm" alt="qr" /><div class="nm">${escapeHtml(m.id)}</div></div>
          <table style="flex:1"><tbody>
            <tr><th style="width:32%">Name</th><td>${escapeHtml(m.name)}</td></tr>
            <tr><th>ID</th><td>${escapeHtml(m.id)}</td></tr>
            <tr><th>Class</th><td>${escapeHtml(m.klass)}</td></tr>
            <tr><th>Father</th><td>${escapeHtml(m.father)}</td></tr>
            <tr><th>Mobile</th><td>${escapeHtml(m.phones)}</td></tr>
            <tr><th>DOB</th><td>${escapeHtml(m.dob || "")}</td></tr>
            <tr><th>Address</th><td>${escapeHtml(m.address || "")}</td></tr>
          </tbody></table>
        </div>
        <p class="small">Printed: ${prettyDate(todayISO())}</p>`,
    });

  const setPhoto = (id, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 420 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/jpeg", 0.82);
        update((st) => ({ ...st, members: st.members.map((m) => (m.id === id ? { ...m, photo: data } : m)) }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <AppShell title="QR ID Cards" subtitle="QR + detail print" back>
      <div className="mt-3 card space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <select value={group} onChange={(e) => { setGroup(e.target.value); setKlass("ALL"); }} className="field">
            <option value="STUDENT">Students</option>
            <option value="STAFF">Teachers & staff</option>
            <option value="ALL">Everyone</option>
          </select>
          <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field">
            <option value="ALL">All classes</option>
            {Array.from(new Set((group === "STUDENT" ? students(s) : staff(s)).map((m) => m.klass).filter(Boolean))).sort().map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID / name" className="field" />
        <button type="button" onClick={() => printCards(cards, true)} className="btn btn-brand w-full">
          <Printer size={17} /> Print all cards ({cards.length})
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {cards.map((m) => (
          <div key={m.id} className="card text-center">
            <div className="mx-auto grid h-24 w-24 place-items-center overflow-hidden rounded-xl" style={{ background: "var(--c-bg)" }}>
              {m.qr ? <img src={m.qr} alt={`QR ${m.id}`} className="h-full w-full object-contain" /> : <QrCode size={30} className="opacity-40" />}
            </div>
            <p className="mt-1 truncate text-[11px] font-black">{m.name}</p>
            <p className="truncate text-[10px] font-bold text-ink/55">{m.id} • {m.klass}</p>
            <div className="mt-1 flex justify-center gap-1">
              <button type="button" onClick={() => printQrWithDetail(m)} className="rounded-lg px-2 py-1 text-[10px] font-black" style={{ background: "color-mix(in srgb, var(--c-brand) 12%, transparent)", color: "var(--c-brand)" }}>
                QR + Detail
              </button>
              <label className="rounded-lg px-2 py-1 text-[10px] font-black" style={{ background: "var(--c-bg)" }}>
                <Camera size={11} className="inline" />
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(m.id, e.target.files?.[0])} />
              </label>
            </div>
          </div>
        ))}
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}