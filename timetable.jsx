import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, Printer } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import { useStore, update } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/timetable")({
  head: () => ({ meta: [{ title: "Time Table — Paragon Public High School" }] }),
  component: TimetablePage,
});

function TimetablePage() {
  const s = useStore();
  const [klass, setKlass] = useState(s.classes[0]?.name || "");
  const [row, setRow] = useState({ period: "", time: "", subject: "", teacher: "" });
  const [print, setPrint] = useState(null);
  const periods = s.timetable[klass] || [];

  const add = (e) => {
    e.preventDefault();
    if (!row.subject) return;
    update((st) => ({
      ...st,
      timetable: { ...st.timetable, [klass]: [...(st.timetable[klass] || []), { ...row, period: row.period || String((st.timetable[klass] || []).length + 1) }] },
    }));
    setRow({ period: "", time: "", subject: "", teacher: "" });
  };

  const remove = (i) => {
    update((st) => ({ ...st, timetable: { ...st.timetable, [klass]: (st.timetable[klass] || []).filter((_, idx) => idx !== i) } }));
  };

  const buildPrint = () => {
    const rows = periods
      .map((p) => `<tr><td>${escapeHtml(p.period)}</td><td>${escapeHtml(p.time)}</td><td>${escapeHtml(p.subject)}</td><td>${escapeHtml(p.teacher)}</td></tr>`)
      .join("");
    setPrint({
      title: "Time Table",
      filename: `timetable-${klass}`,
      html: `${letterhead(s.school, "Time Table", s.school.logo)}
        <h2 class="rt">${escapeHtml(klass)} — Time Table</h2>
        <table><thead><tr><th>Period</th><th>Time</th><th>Subject</th><th>Teacher</th></tr></thead><tbody>${rows}</tbody></table>`,
    });
  };

  return (
    <AppShell title="Time Table" subtitle="Class wise period schedule" back>
      <div className="mt-3 flex gap-2">
        <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field flex-1">
          {s.classes.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
        <button type="button" onClick={buildPrint} className="btn btn-soft shrink-0">
          <Printer size={17} /> Print
        </button>
      </div>

      <form onSubmit={add} className="card mt-3 grid grid-cols-2 gap-2">
        <input className="field" placeholder="Period #" value={row.period} onChange={(e) => setRow({ ...row, period: e.target.value })} />
        <input className="field" placeholder="Time (08:00 - 08:40)" value={row.time} onChange={(e) => setRow({ ...row, time: e.target.value })} />
        <input className="field" placeholder="Subject" value={row.subject} onChange={(e) => setRow({ ...row, subject: e.target.value })} />
        <input className="field" placeholder="Teacher" value={row.teacher} onChange={(e) => setRow({ ...row, teacher: e.target.value })} />
        <button type="submit" className="btn btn-brand col-span-2">
          <Plus size={18} /> Period add karein
        </button>
      </form>

      <div className="mt-3 space-y-2">
        {periods.length === 0 ? <p className="py-6 text-center text-sm font-semibold text-ink/50">Is class ka time table khali hai.</p> : null}
        {periods.map((p, i) => (
          <div key={i} className="row-item">
            <div className="grid h-10 w-10 place-items-center rounded-lg text-xs font-black" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
              {p.period}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black">{p.subject}</p>
              <p className="text-[11px] font-semibold text-ink/55">{p.time} • {p.teacher}</p>
            </div>
            <button type="button" onClick={() => remove(i)} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-lg" style={{ color: "var(--c-danger)" }}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}