import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Plus, Printer, Phone } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import PrintPreview from "@/components/PrintPreview";
import { useStore, getState, memberById, students, update, todayISO, prettyDate } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/visits")({
  head: () => ({ meta: [{ title: "Annual Visits — Paragon Public High School" }] }),
  component: VisitsPage,
});

function VisitsPage() {
  const s = useStore();
  const [form, setForm] = useState({ date: todayISO(), authority: "", purpose: "" });
  const [active, setActive] = useState(s.visits[0]?.id || "");
  const [scan, setScan] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [picked, setPicked] = useState([]);
  const [print, setPrint] = useState(null);

  const list = students(s);
  const visits = s.visits;
  const marks = s.visitMarks[active] || {};

  const statusFor = (vid, mid) => s.visitMarks[vid]?.[mid] || "—";

  const filtered = list.filter((m) => {
    const sts = visits.map((v) => statusFor(v.id, m.id));
    const missed = sts.filter((x) => x === "Absent").length;
    const present = sts.filter((x) => x === "Present").length;
    if (filter === "MISSED_ANY") return missed > 0;
    if (filter === "MISSED_ALL") return visits.length > 0 && present === 0;
    if (filter === "PRESENT_ALL") return visits.length > 0 && present === visits.length;
    return true;
  });

  const createVisit = (e) => {
    e.preventDefault();
    if (!form.authority) return;
    const id = "v" + Date.now();
    update((st) => ({ ...st, visits: [...st.visits, { id, ...form }] }));
    setActive(id);
    setForm({ date: todayISO(), authority: "", purpose: "" });
  };

  const setStatus = (memberId, status) => {
    if (!active) {
      alert("Pehle visit select ya create karein");
      return;
    }
    update((st) => ({
      ...st,
      visitMarks: { ...st.visitMarks, [active]: { ...(st.visitMarks[active] || {}), [memberId]: status } },
    }));
  };

  const onScan = (code) => {
    const fresh = getState();
    const m = memberById(fresh, code);
    if (!m || m.role !== "STUDENT") return { status: "bad", name: code, msg: "Student QR nahi mila" };
    if (!active) return { status: "bad", name: m.name, msg: "Pehle visit select karein" };
    if (fresh.visitMarks[active]?.[m.id]) {
      return { status: "dup", name: m.name, msg: "Is visit mein pehle mark ho chuka hai" };
    }
    setStatus(m.id, "Present");
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: "Visit Present" };
  };

  const buildPrint = () => {
    const chosen = picked.length ? filtered.filter((m) => picked.includes(m.id)) : filtered;
    const head = visits.map((v) => `<th>${escapeHtml(v.authority || prettyDate(v.date))}</th>`).join("");
    const rows = chosen
      .map((m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.father)}</td><td>${escapeHtml(m.klass)}</td>${visits.map((v) => `<td>${statusFor(v.id, m.id)}</td>`).join("")}</tr>`)
      .join("");
    setPrint({
      title: "Visit Attendance",
      filename: "visits",
      html: `${letterhead(s.school, "Annual Visits", s.school.logo)}
        <h2 class="rt">Annual Visit Attendance</h2>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Father</th><th>Class</th>${head}</tr></thead><tbody>${rows || '<tr><td colspan="5">No records</td></tr>'}</tbody></table>
        <div class="foot"><span>Total: ${chosen.length}</span><span>Signature: ________________</span></div>`,
    });
  };

  return (
    <AppShell title="Annual Visits" subtitle="QR visit attendance + reports" back>
      <form onSubmit={createVisit} className="mt-3 card grid grid-cols-2 gap-2">
        <div>
          <label className="label">Visit date</label>
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field" />
        </div>
        <div>
          <label className="label">Visitor / authority</label>
          <input value={form.authority} onChange={(e) => setForm({ ...form, authority: e.target.value })} placeholder="Visit 1 — CEO" className="field" />
        </div>
        <div className="col-span-2">
          <label className="label">Purpose</label>
          <input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Inspection" className="field" />
        </div>
        <button type="submit" className="btn btn-brand col-span-2">
          <Plus size={17} /> Visit create karein
        </button>
      </form>

      <div className="mt-3 card">
        <label className="label">Active visit</label>
        <select value={active} onChange={(e) => setActive(e.target.value)} className="field">
          <option value="">Select visit</option>
          {visits.map((v) => (
            <option key={v.id} value={v.id}>{v.authority || v.purpose} — {prettyDate(v.date)}</option>
          ))}
        </select>

        <button type="button" onClick={() => setScan(true)} className="btn btn-brand mt-2 w-full">
          <QrCode size={18} /> QR scan se visit attendance
        </button>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="field">
            <option value="ALL">All students</option>
            <option value="MISSED_ANY">Absent in any visit</option>
            <option value="MISSED_ALL">Absent in all visits</option>
            <option value="PRESENT_ALL">Present in all visits</option>
          </select>
          <button type="button" onClick={buildPrint} className="btn btn-soft">
            <Printer size={17} /> Print
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {filtered.length === 0 ? <p className="py-6 text-center text-sm font-semibold text-ink/50">Koi student nahi mila.</p> : null}
        {filtered.map((m) => (
          <div key={m.id} className="card">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={picked.includes(m.id)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))}
                aria-label="Select"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{m.name}</p>
                <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass}</p>
              </div>
              {m.phones ? (
                <a href={`tel:${m.phones.split(",")[0]}`} aria-label="Call" className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: "color-mix(in srgb, var(--c-ok) 14%, transparent)", color: "var(--c-ok)" }}>
                  <Phone size={16} />
                </a>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {visits.map((v, i) => {
                const stt = statusFor(v.id, m.id);
                return (
                  <span
                    key={v.id}
                    className="chip"
                    style={{
                      background: stt === "Present" ? "color-mix(in srgb, var(--c-ok) 15%, transparent)" : stt === "Absent" ? "color-mix(in srgb, var(--c-danger) 12%, transparent)" : "var(--c-bg)",
                      color: stt === "Present" ? "var(--c-ok)" : stt === "Absent" ? "var(--c-danger)" : "var(--c-muted)",
                    }}
                  >
                    V{i + 1}: {stt}
                  </span>
                );
              })}
            </div>
            <div className="mt-1 flex gap-1">
              <button type="button" onClick={() => setStatus(m.id, "Present")} className="flex-1 rounded-lg py-1.5 text-[11px] font-black" style={{ background: "color-mix(in srgb, var(--c-ok) 14%, transparent)", color: "var(--c-ok)" }}>
                Present
              </button>
              <button type="button" onClick={() => setStatus(m.id, "Absent")} className="flex-1 rounded-lg py-1.5 text-[11px] font-black" style={{ background: "color-mix(in srgb, var(--c-danger) 12%, transparent)", color: "var(--c-danger)" }}>
                Absent
              </button>
            </div>
          </div>
        ))}
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Visit attendance scan" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}