import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Camera, CheckCheck, Download, Printer, Users, UserCheck } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import PrintPreview from "@/components/PrintPreview";
import {
  useStore, getState, todayISO, prettyDate, memberById, setAttendance, update,
  statsFor, students, staff, exportCSV,
} from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/attendance")({
  head: () => ({ meta: [{ title: "Mark Attendance — Paragon Public High School" }] }),
  component: AttendancePage,
});

function autoStatus(s) {
  const [h, mi] = String(s.school.startTime || "08:00").split(":").map(Number);
  const limit = new Date();
  limit.setHours(h || 8, (mi || 0) + Number(s.school.grace || 0), 0, 0);
  return new Date() > limit ? "Late" : "Present";
}

function AttendancePage() {
  const s = useStore();
  const [date, setDate] = useState(todayISO());
  const [scope, setScope] = useState("ALL");
  const [klass, setKlass] = useState("ALL");
  const [mode, setMode] = useState("AUTO");
  const [scan, setScan] = useState(false);
  const [last, setLast] = useState(null);
  const [print, setPrint] = useState(null);

  const all = s.members;
  let list = all;
  if (scope === "STUDENT") list = students(s);
  if (scope === "STAFF") list = staff(s);
  if (klass !== "ALL") list = list.filter((m) => m.klass === klass);
  const st = statsFor(s, date, list);
  const day = s.attendance[date] || {};
  const checkins = Object.entries(day)
    .map(([id, a]) => ({ id, ...a, member: all.find((m) => m.id === id) }))
    .filter((x) => x.member)
    .reverse();

  const onScan = (code) => {
    const fresh = getState();
    const m = memberById(fresh, code);
    if (!m) return { status: "bad", name: code, msg: "Invalid QR — is ID ka record nahi mila" };
    const existing = (fresh.attendance[date] || {})[m.id];
    if (existing) {
      return { status: "dup", name: m.name, msg: `${existing.status} pehle lag chuki hai (${existing.time})` };
    }
    const status = mode === "AUTO" ? autoStatus(fresh) : mode;
    setAttendance(date, m.id, status, "QR");
    setLast({ name: m.name, detail: `${m.id} • ${m.klass}`, status });
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: status };
  };

  const markAllPresent = () => {
    if (!confirm("Is list ke sab members ko Present mark karein?")) return;
    update((stt) => {
      const d = { ...(stt.attendance[date] || {}) };
      list.forEach((m) => {
        if (!d[m.id]) d[m.id] = { status: "Present", time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), via: "Bulk" };
      });
      return { ...stt, attendance: { ...stt.attendance, [date]: d } };
    });
  };

  const saveAndMarkAbsent = () => {
    if (!confirm("Sab attendance save karein aur jo scan nahi hue unhein Absent mark karein?")) return;
    update((stt) => {
      const d = { ...(stt.attendance[date] || {}) };
      const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      all.forEach((m) => {
        if (!d[m.id]) d[m.id] = { status: "Absent", time, via: "Auto" };
      });
      return { ...stt, attendance: { ...stt.attendance, [date]: d } };
    });
    alert("Attendance save ho gayi. Ghair hazir members Absent mark ho gaye.");
  };

  const exportCsv = () => {
    const rows = all.map((m) => {
      const a = day[m.id];
      return [date, m.id, m.name, m.role, m.klass, a?.status || "Unmarked", a?.time || "", a?.via || ""];
    });
    exportCSV(["Date", "ID", "Name", "Role", "Class/Dept", "Status", "Time", "Via"], rows, `attendance-${date}.csv`);
  };

  const buildPrint = () => {
    const rows = list
      .map((m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.klass)}</td><td>${escapeHtml(day[m.id]?.status || "—")}</td><td>${escapeHtml(day[m.id]?.time || "")}</td></tr>`)
      .join("");
    setPrint({
      title: "Attendance Register",
      filename: `attendance-${date}`,
      html: `${letterhead(s.school, "Attendance Register", s.school.logo)}
        <h2 class="rt">Daily Attendance — ${prettyDate(date)}</h2>
        <p class="small">Present: ${st.Present + st.Late} • Leave: ${st.Leave} • Absent: ${st.Absent} • Pending: ${st.Unmarked} • Rate: ${st.pct}%</p>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Class / Dept</th><th>Status</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="sig"><div>Class Teacher</div><div>Principal</div></div>`,
    });
  };

  return (
    <AppShell title="Mark Attendance" subtitle="QR scan se hazri lagayein" back>
      <div className="mt-3 card">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
          </div>
          <div>
            <label className="label">Scan status</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)} className="field">
              <option value="AUTO">Auto (school time)</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Leave">Leave</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
          <div>
            <label className="label">Kis ki attendance</label>
            <select value={scope} onChange={(e) => { setScope(e.target.value); setKlass("ALL"); }} className="field">
              <option value="ALL">All school (students + staff)</option>
              <option value="STUDENT">Students only</option>
              <option value="STAFF">Teachers & staff only</option>
            </select>
          </div>
          <div>
            <label className="label">Class</label>
            <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field">
              <option value="ALL">All</option>
              {Array.from(new Set(all.map((m) => m.klass).filter(Boolean))).sort().map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <button type="button" onClick={() => setScan(true)} className="btn btn-brand mt-3 w-full py-3 text-base">
          <Camera size={20} /> Camera se QR scan karein
        </button>

        {last ? (
          <div className="mt-2 rounded-2xl px-3 py-3 text-white" style={{ background: "var(--c-ok)" }}>
            <p className="text-[11px] font-black uppercase tracking-wide">Aakhri scan • {last.status}</p>
            <p className="text-xl font-black leading-tight">{last.name}</p>
            <p className="text-xs font-semibold opacity-90">{last.detail}</p>
          </div>
        ) : (
          <p className="mt-2 text-center text-[11px] font-semibold text-ink/50">Scan shuru karein — bacha ka naam screen par bara nazar aayega</p>
        )}

        <div className="mt-3 grid grid-cols-5 gap-1 text-center">
          {[
            ["Present", st.Present, "var(--c-ok)"],
            ["Late", st.Late, "var(--c-warn)"],
            ["Leave", st.Leave, "#a16207"],
            ["Absent", st.Absent, "var(--c-danger)"],
            ["Pending", st.Unmarked, "var(--c-muted)"],
          ].map(([label, val, color]) => (
            <div key={label} className="rounded-lg py-1.5" style={{ background: "var(--c-bg)" }}>
              <p className="text-[10px] font-black uppercase" style={{ color }}>{label}</p>
              <p className="text-base font-black">{val}</p>
            </div>
          ))}
        </div>
        <p className="mt-1 text-center text-[11px] font-bold text-ink/55">Rate {st.pct}% • Total {st.total}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={saveAndMarkAbsent} className="btn btn-accent">
          <CheckCheck size={17} /> Save + Absent
        </button>
        <button type="button" onClick={markAllPresent} className="btn btn-soft">
          <UserCheck size={17} /> All Present
        </button>
        <button type="button" onClick={exportCsv} className="btn btn-soft">
          <Download size={17} /> CSV
        </button>
        <button type="button" onClick={buildPrint} className="btn btn-soft">
          <Printer size={17} /> Print
        </button>
      </div>

      <h2 className="section-title">RECORDED CHECK-INS ({checkins.length})</h2>
      <div className="space-y-2">
        {checkins.length === 0 ? (
          <div className="card text-center">
            <QrCode className="mx-auto opacity-30" />
            <p className="mt-2 text-sm font-bold">Abhi koi check-in nahi</p>
          </div>
        ) : (
          checkins.map((c) => (
            <div key={c.id} className="row-item">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
                <Users size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{c.member.name}</p>
                <p className="text-[11px] font-semibold text-ink/55">{c.id} • {c.member.klass} • {c.via}</p>
              </div>
              <span
                className="chip"
                style={{
                  background: c.status === "Present" ? "color-mix(in srgb, var(--c-ok) 15%, transparent)" : c.status === "Late" ? "color-mix(in srgb, var(--c-warn) 18%, transparent)" : "color-mix(in srgb, var(--c-danger) 12%, transparent)",
                  color: c.status === "Present" ? "var(--c-ok)" : c.status === "Late" ? "var(--c-warn)" : "var(--c-danger)",
                }}
              >
                {c.status} {c.time}
              </span>
            </div>
          ))
        )}
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Attendance QR Scan" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}