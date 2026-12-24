import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Search, Printer, CheckCheck, History, Users } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import PrintPreview from "@/components/PrintPreview";
import {
  useStore, getState, todayISO, prettyDate, memberById, setAttendance, update,
  statsFor, memberRange, students, staff,
} from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/attendance-view")({
  head: () => ({ meta: [{ title: "View / Update Attendance — Paragon Public High School" }] }),
  component: ViewAttendancePage,
});

const BTNS = [
  { key: "Present", color: "var(--c-ok)" },
  { key: "Late", color: "var(--c-warn)" },
  { key: "Leave", color: "#a16207" },
  { key: "Absent", color: "var(--c-danger)" },
];

function ViewAttendancePage() {
  const s = useStore();
  const [date, setDate] = useState(todayISO());
  const [q, setQ] = useState("");
  const [scan, setScan] = useState(false);
  const [selected, setSelected] = useState(null);
  const [from, setFrom] = useState(todayISO().slice(0, 8) + "01");
  const [to, setTo] = useState(todayISO());
  const [role, setRole] = useState("STUDENT");
  const [print, setPrint] = useState(null);

  let list = role === "STUDENT" ? students(s) : role === "STAFF" ? staff(s) : s.members;
  if (q) list = list.filter((m) => `${m.id} ${m.name} ${m.father} ${m.klass}`.toLowerCase().includes(q.toLowerCase()));
  const day = s.attendance[date] || {};
  const st = statsFor(s, date, list);
  const sel = selected ? memberById(s, selected) : null;
  const selRange = sel ? memberRange(s, sel.id, from, to) : null;

  const onScan = (code) => {
    const m = memberById(getState(), code);
    if (!m) return { status: "bad", name: code, msg: "Invalid QR / ID" };
    setSelected(m.id);
    setQ(m.name);
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: "Record khul gaya" };
  };

  const setStatus = (id, status) => setAttendance(date, id, status, "Manual");

  const saveAll = () => {
    if (!confirm("Sab attendance save karein aur jo scan nahi hue unhein Absent mark karein?")) return;
    update((stt) => {
      const d = { ...(stt.attendance[date] || {}) };
      const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      s.members.forEach((m) => {
        if (!d[m.id]) d[m.id] = { status: "Absent", time, via: "Auto" };
      });
      return { ...stt, attendance: { ...stt.attendance, [date]: d } };
    });
    alert("Attendance save ho gayi.");
  };

  const buildRegister = () => {
    const rows = list
      .map((m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.klass)}</td><td>${escapeHtml(day[m.id]?.status || "—")}</td><td>${escapeHtml(day[m.id]?.time || "")}</td></tr>`)
      .join("");
    setPrint({
      title: "Attendance Register",
      filename: `register-${date}`,
      html: `${letterhead(s.school, "Attendance Register", s.school.logo)}
        <h2 class="rt">${prettyDate(date)} — ${role === "STUDENT" ? "Students" : role === "STAFF" ? "Staff" : "All"}</h2>
        <p class="small">Present ${st.Present + st.Late} • Leave ${st.Leave} • Absent ${st.Absent} • Pending ${st.Unmarked}</p>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Class</th><th>Status</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>`,
    });
  };

  const buildHistory = () => {
    if (!sel) return;
    const dates = Object.keys(s.attendance).filter((d) => d >= from && d <= to && s.attendance[d]?.[sel.id]).sort().reverse();
    const rows = dates
      .map((d) => `<tr><td>${prettyDate(d)}</td><td>${escapeHtml(s.attendance[d][sel.id].status)}</td><td>${escapeHtml(s.attendance[d][sel.id].time)}</td><td>${escapeHtml(s.attendance[d][sel.id].via)}</td></tr>`)
      .join("");
    setPrint({
      title: "Student Attendance History",
      filename: `history-${sel.id}`,
      html: `${letterhead(s.school, "Attendance History", s.school.logo)}
        <h2 class="rt">${escapeHtml(sel.name)} — ${escapeHtml(sel.klass)}</h2>
        <div class="box">ID: ${escapeHtml(sel.id)} • Father: ${escapeHtml(sel.father)} • Period: ${prettyDate(from)} to ${prettyDate(to)}</div>
        <div class="box">Present ${selRange.present} • Late ${selRange.late} • Leave ${selRange.leave} • Absent ${selRange.absent} • Percentage ${selRange.pct}%</div>
        <table><thead><tr><th>Date</th><th>Status</th><th>Time</th><th>Source</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No records</td></tr>'}</tbody></table>
        <div class="sig"><div>Class Teacher</div><div>Principal</div></div>`,
    });
  };

  return (
    <AppShell title="View / Update Attendance" subtitle="Search, QR scan, date wise history" back>
      <div className="mt-3 card">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)" }}>
            <Search size={17} className="opacity-50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / ID / QR" className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none" />
          </div>
          <button type="button" onClick={() => setScan(true)} aria-label="QR Scan" className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: "var(--c-brand)" }}>
            <QrCode size={20} />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label className="label">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
          </div>
          <div>
            <label className="label">Group</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="field">
              <option value="STUDENT">Students</option>
              <option value="STAFF">Teachers & staff</option>
              <option value="ALL">All school</option>
            </select>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-5 gap-1 text-center">
          {[
            ["P", st.Present, "var(--c-ok)"],
            ["L", st.Late, "var(--c-warn)"],
            ["Lv", st.Leave, "#a16207"],
            ["A", st.Absent, "var(--c-danger)"],
            ["—", st.Unmarked, "var(--c-muted)"],
          ].map(([l, v, c]) => (
            <div key={l} className="rounded-lg py-1" style={{ background: "var(--c-bg)" }}>
              <p className="text-[10px] font-black" style={{ color: c }}>{l}</p>
              <p className="text-sm font-black">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-2 flex gap-2">
          <button type="button" onClick={saveAll} className="btn btn-accent flex-1">
            <CheckCheck size={17} /> Save + Absent
          </button>
          <button type="button" onClick={buildRegister} className="btn btn-soft">
            <Printer size={17} />
          </button>
        </div>
      </div>

      {sel ? (
        <div className="mt-3 card" style={{ borderColor: "var(--c-brand)", borderWidth: 2 }}>
          <div className="flex items-start gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
              <Users size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-black">{sel.name}</p>
              <p className="text-[11px] font-semibold text-ink/60">{sel.id} • {sel.klass} • {sel.father}</p>
            </div>
            <button type="button" onClick={() => setSelected(null)} className="text-xs font-bold text-ink/50">Band</button>
          </div>

          <p className="mt-2 text-xs font-bold text-ink/60">
            Aaj: {day[sel.id]?.status || "Unmarked"} {day[sel.id]?.time || ""}
          </p>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label className="label">History from</label>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field" />
            </div>
            <div>
              <label className="label">To</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field" />
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-black">
            <span className="chip" style={{ background: "color-mix(in srgb, var(--c-ok) 15%, transparent)", color: "var(--c-ok)" }}>Present {selRange.present}</span>
            <span className="chip" style={{ background: "color-mix(in srgb, var(--c-warn) 18%, transparent)", color: "var(--c-warn)" }}>Late {selRange.late}</span>
            <span className="chip" style={{ background: "color-mix(in srgb, var(--c-danger) 12%, transparent)", color: "var(--c-danger)" }}>Absent {selRange.absent}</span>
            <span className="chip" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>{selRange.pct}%</span>
          </div>

          <button type="button" onClick={buildHistory} className="btn btn-brand mt-2 w-full">
            <History size={17} /> History print / save
          </button>
        </div>
      ) : null}

      <div className="mt-3 space-y-2">
        {list.map((m) => (
          <div key={m.id} className="row-item">
            <button type="button" onClick={() => setSelected(m.id)} className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-black">{m.name}</p>
              <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass}</p>
            </button>
            <div className="flex gap-1">
              {BTNS.map((b) => {
                const active = day[m.id]?.status === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setStatus(m.id, b.key)}
                    className="grid h-10 w-10 place-items-center rounded-lg text-[11px] font-black"
                    style={active ? { background: b.color, color: "#fff" } : { background: "var(--c-bg)", color: b.color }}
                  >
                    {b.key === "Present" ? "P" : b.key === "Late" ? "L" : b.key === "Leave" ? "Lv" : "A"}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Student search scan" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}