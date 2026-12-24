import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, Download } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import { useStore, todayISO, prettyDate, memberRange, students, staff, exportCSV } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/attendance-history")({
  head: () => ({ meta: [{ title: "Attendance History — Paragon Public High School" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const s = useStore();
  const [from, setFrom] = useState(todayISO().slice(0, 8) + "01");
  const [to, setTo] = useState(todayISO());
  const [role, setRole] = useState("STUDENT");
  const [klass, setKlass] = useState("ALL");
  const [print, setPrint] = useState(null);

  let list = role === "STUDENT" ? students(s) : role === "STAFF" ? staff(s) : s.members;
  if (klass !== "ALL") list = list.filter((m) => m.klass === klass);
  const rows = list.map((m) => ({ m, r: memberRange(s, m.id, from, to) }));
  const totals = rows.reduce(
    (acc, x) => ({
      present: acc.present + x.r.present,
      late: acc.late + x.r.late,
      leave: acc.leave + x.r.leave,
      absent: acc.absent + x.r.absent,
    }),
    { present: 0, late: 0, leave: 0, absent: 0 }
  );
  const marked = totals.present + totals.late + totals.leave + totals.absent;
  const pct = marked ? Math.round(((totals.present + totals.late) / marked) * 100) : 0;

  const buildPrint = () => {
    const tr = rows
      .map((x, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(x.m.id)}</td><td>${escapeHtml(x.m.name)}</td><td>${escapeHtml(x.m.klass)}</td><td>${x.r.present}</td><td>${x.r.late}</td><td>${x.r.leave}</td><td>${x.r.absent}</td><td>${x.r.pct}%</td></tr>`)
      .join("");
    setPrint({
      title: "Attendance History",
      filename: `attendance-history-${from}-${to}`,
      html: `${letterhead(s.school, "Attendance History", s.school.logo)}
        <h2 class="rt">${prettyDate(from)} to ${prettyDate(to)}</h2>
        <p class="small">Present ${totals.present} • Late ${totals.late} • Leave ${totals.leave} • Absent ${totals.absent} • Overall ${pct}%</p>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Class / Dept</th><th>Present</th><th>Late</th><th>Leave</th><th>Absent</th><th>%</th></tr></thead><tbody>${tr}</tbody></table>
        <div class="sig"><div>Prepared by</div><div>Principal</div></div>`,
    });
  };

  const exportCsv = () =>
    exportCSV(
      ["ID", "Name", "Class", "Present", "Late", "Leave", "Absent", "Percent"],
      rows.map((x) => [x.m.id, x.m.name, x.m.klass, x.r.present, x.r.late, x.r.leave, x.r.absent, x.r.pct]),
      `attendance-history-${from}-${to}.csv`
    );

  return (
    <AppShell title="Attendance History" subtitle="Present / leave / absent counts" back>
      <div className="mt-3 card grid grid-cols-2 gap-2">
        <div>
          <label className="label">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label">Group</label>
          <select value={role} onChange={(e) => { setRole(e.target.value); setKlass("ALL"); }} className="field">
            <option value="STUDENT">Students</option>
            <option value="STAFF">Teachers & staff</option>
            <option value="ALL">All school</option>
          </select>
        </div>
        <div>
          <label className="label">Class</label>
          <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field">
            <option value="ALL">All</option>
            {Array.from(new Set(s.members.map((m) => m.klass).filter(Boolean))).sort().map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
        {[
          ["Present", totals.present, "var(--c-ok)"],
          ["Late", totals.late, "var(--c-warn)"],
          ["Leave", totals.leave, "#a16207"],
          ["Absent", totals.absent, "var(--c-danger)"],
        ].map(([l, v, c]) => (
          <div key={l} className="card py-2">
            <p className="text-[10px] font-black uppercase" style={{ color: c }}>{l}</p>
            <p className="text-lg font-black">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-center text-xs font-black">Overall attendance: {pct}%</p>

      <div className="mt-2 flex gap-2">
        <button type="button" onClick={buildPrint} className="btn btn-brand flex-1">
          <Printer size={17} /> Print / PDF
        </button>
        <button type="button" onClick={exportCsv} className="btn btn-soft">
          <Download size={17} /> CSV
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {rows.map(({ m, r }) => (
          <div key={m.id} className="row-item">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black">{m.name}</p>
              <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass}</p>
              <p className="mt-0.5 text-[11px] font-bold">
                <span style={{ color: "var(--c-ok)" }}>P {r.present}</span> • <span style={{ color: "var(--c-warn)" }}>L {r.late}</span> • <span style={{ color: "#a16207" }}>Lv {r.leave}</span> • <span style={{ color: "var(--c-danger)" }}>A {r.absent}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-black" style={{ color: r.pct >= 75 ? "var(--c-ok)" : r.pct >= 50 ? "var(--c-warn)" : "var(--c-danger)" }}>{r.pct}%</p>
              <p className="text-[10px] font-bold text-ink/45">{r.marked} days</p>
            </div>
          </div>
        ))}
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}