import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2, Printer, MessageSquare, QrCode, Check } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import QrScanner from "@/components/QrScanner";
import { useStore, getState, memberById, students, staff, update, todayISO } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/opinion")({
  head: () => ({ meta: [{ title: "Teacher Opinion — Paragon Public High School" }] }),
  component: OpinionPage,
});

const CONDITIONS = [
  "Intelligent",
  "Very Good",
  "Good",
  "Normal",
  "Average",
  "Weak",
  "Very Weak",
  "Irregular",
  "Hardworking",
  "Slow Learner",
  "Careless",
  "Needs Improvement",
  "Well Disciplined",
  "Polite & Obedient",
];

function OpinionPage() {
  const s = useStore();
  const [klass, setKlass] = useState("ALL");
  const [teacher, setTeacher] = useState("");
  const [subject, setSubject] = useState("");
  const [openId, setOpenId] = useState("");
  const [condition, setCondition] = useState(CONDITIONS[0]);
  const [remarks, setRemarks] = useState("");
  const [scan, setScan] = useState(false);
  const [print, setPrint] = useState(null);

  const teachers = staff(s);
  const list = students(s).filter((m) => klass === "ALL" || m.klass === klass);
  const latestFor = (id) => s.opinions.find((o) => o.studentId === id);

  const openStudent = (m) => {
    if (openId === m.id) {
      setOpenId("");
      return;
    }
    const last = latestFor(m.id);
    setOpenId(m.id);
    setCondition(last?.condition || CONDITIONS[0]);
    setRemarks(last?.remarks || "");
  };

  const onScan = (code) => {
    const m = memberById(getState(), code);
    if (!m) return { status: "bad", name: code, msg: "Invalid QR" };
    setKlass(m.klass);
    setOpenId(m.id);
    setCondition(latestFor(m.id)?.condition || CONDITIONS[0]);
    setRemarks(latestFor(m.id)?.remarks || "");
    return { status: "ok", name: m.name, detail: m.klass, msg: "Student khul gaya — option chunein" };
  };

  const save = () => {
    if (!openId) return;
    if (!teacher) {
      alert("Pehle teacher select karein");
      return;
    }
    if (!remarks.trim()) {
      alert("Remarks likhein");
      return;
    }
    update((st) => ({
      ...st,
      opinions: [{ id: "o" + Date.now(), studentId: openId, teacher, subject, condition, remarks: remarks.trim(), date: todayISO() }, ...st.opinions],
    }));
    window.base44NativeBridge?.haptics?.notification?.("success");
    setOpenId("");
    setRemarks("");
  };

  const remove = (id) => update((st) => ({ ...st, opinions: st.opinions.filter((o) => o.id !== id) }));

  const buildPrint = () => {
    const rows = s.opinions
      .map((o) => {
        const m = s.members.find((x) => x.id === o.studentId);
        return `<tr><td>${escapeHtml(o.date)}</td><td>${escapeHtml(m?.name || o.studentId)}</td><td>${escapeHtml(m?.klass || "")}</td><td>${escapeHtml(o.teacher)}</td><td>${escapeHtml(o.condition)}</td><td>${escapeHtml(o.remarks)}</td></tr>`;
      })
      .join("");
    setPrint({
      title: "Teacher Opinions",
      filename: "teacher-opinions",
      html: `${letterhead(s.school, "Teacher Opinion Report", s.school.logo)}
        <h2 class="rt">Teacher Opinions</h2>
        <table><thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Teacher</th><th>Condition</th><th>Remarks</th></tr></thead><tbody>${rows || '<tr><td colspan="6">No records</td></tr>'}</tbody></table>`,
    });
  };

  return (
    <AppShell title="Teacher Opinion" subtitle="Class chunein, har student ka option aur remarks" back>
      <div className="mt-3 card space-y-2">
        <div>
          <label className="label">Teacher</label>
          <select
            value={teacher}
            onChange={(e) => {
              setTeacher(e.target.value);
              const t = teachers.find((x) => x.name === e.target.value);
              setSubject(t?.subject || t?.klass || "");
            }}
            className="field"
          >
            <option value="">Teacher select karein</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.name}>{t.name} — {t.klass}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">Class</label>
            <select value={klass} onChange={(e) => { setKlass(e.target.value); setOpenId(""); }} className="field">
              <option value="ALL">All classes ({students(s).length})</option>
              {s.classes.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({students(s).filter((m) => m.klass === c.name).length})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setScan(true)}
            aria-label="Scan student QR"
            className="mt-5 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white"
            style={{ background: "var(--c-brand)" }}
          >
            <QrCode size={20} />
          </button>
        </div>

        <div>
          <label className="label">Subject / role (optional)</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Mathematics" className="field" />
        </div>
      </div>

      <h2 className="section-title">
        {klass === "ALL" ? "ALL STUDENTS" : klass} — {list.length} {list.length === 1 ? "STUDENT" : "STUDENTS"}
      </h2>
      <div className="space-y-2">
        {list.length === 0 ? <p className="card text-center text-sm font-bold text-ink/50">Is class mein koi student nahi.</p> : null}
        {list.map((m) => {
          const last = latestFor(m.id);
          const open = openId === m.id;
          return (
            <div key={m.id}>
              <button
                type="button"
                onClick={() => openStudent(m)}
                className="row-item"
                style={open ? { borderColor: "var(--c-brand)", borderWidth: 2 } : undefined}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black">{m.name}</p>
                  <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass}</p>
                </div>
                {last ? (
                  <span className="chip" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>{last.condition}</span>
                ) : (
                  <span className="text-[11px] font-bold text-ink/40">No opinion</span>
                )}
              </button>

              {open ? (
                <div className="card mt-1 space-y-2">
                  <p className="label">Condition — option chunein ({CONDITIONS.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {CONDITIONS.map((c) => {
                      const active = condition === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCondition(c)}
                          className="chip min-h-10 px-3"
                          style={{
                            background: active ? "var(--c-brand)" : "var(--c-bg)",
                            color: active ? "#fff" : "var(--c-ink)",
                            border: "1px solid var(--c-line)",
                          }}
                        >
                          {active ? <Check size={13} /> : null} {c}
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={2}
                    placeholder="Remarks (parent report mein aayenge)"
                    className="field"
                  />
                  <button type="button" onClick={save} className="btn btn-brand w-full">
                    {m.name} ka opinion save karein
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between px-1">
        <h2 className="section-title mb-0 mt-0">SAVED OPINIONS ({s.opinions.length})</h2>
        <button type="button" onClick={buildPrint} className="btn btn-soft min-h-9 shrink-0 px-3 text-xs">
          <Printer size={15} /> Print all
        </button>
      </div>

      <div className="mt-2 space-y-2">
        {s.opinions.length === 0 ? (
          <div className="card text-center">
            <MessageSquare className="mx-auto opacity-30" />
            <p className="mt-2 text-sm font-bold">Abhi koi opinion nahi</p>
          </div>
        ) : (
          s.opinions.map((o) => {
            const m = s.members.find((x) => x.id === o.studentId);
            return (
              <div key={o.id} className="card">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black">{m?.name || o.studentId} <span className="text-[11px] font-semibold text-ink/50">({m?.klass})</span></p>
                    <p className="text-[11px] font-semibold text-ink/55">{o.teacher} • {o.condition}</p>
                    <p className="mt-1 text-xs">{o.remarks}</p>
                  </div>
                  <button type="button" onClick={() => remove(o.id)} aria-label="Delete" className="grid h-11 w-11 place-items-center rounded-lg" style={{ color: "var(--c-danger)" }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Student QR scan" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}