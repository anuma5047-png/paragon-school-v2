import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Plus, Trash2, Printer, Download, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import PrintPreview from "@/components/PrintPreview";
import {
  useStore, getState, memberById, students, update, todayISO, prettyDate,
  memberRange, gradeOf, resultOf, exportCSV,
} from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/marks")({
  head: () => ({ meta: [{ title: "Tests & Marks — Paragon Public High School" }] }),
  component: MarksPage,
});

function MarksPage() {
  const s = useStore();
  const [f, setF] = useState({ examType: "Test", testName: s.tests[0] || "Monthly Test", klass: s.classes[0]?.name || "", teacher: "", subject: "", total: 100, obtained: "" });
  const [studentId, setStudentId] = useState("");
  const [q, setQ] = useState("");
  const [scan, setScan] = useState(false);
  const [newTest, setNewTest] = useState("");
  const [print, setPrint] = useState(null);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const list = students(s).filter((m) => (f.klass ? m.klass === f.klass : true));
  const found = q ? list.filter((m) => `${m.id} ${m.name} ${m.father}`.toLowerCase().includes(q.toLowerCase())) : list;
  const student = studentId ? memberById(s, studentId) : null;
  const myMarks = s.marks.filter((m) => m.memberId === studentId);
  const pct = (m) => Math.round((Number(m.obtained) / Number(m.total || 1)) * 100);
  const recent = s.marks.filter((m) => !f.testName || m.testName === f.testName).slice().reverse().slice(0, 40);

  const onScan = (code) => {
    const m = memberById(getState(), code);
    if (!m || m.role !== "STUDENT") return { status: "bad", name: code, msg: "Student ka QR nahi mila" };
    setStudentId(m.id);
    setQ(m.name);
    set("klass", m.klass);
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: "Marks likhein" };
  };

  const saveMark = (e) => {
    e.preventDefault();
    if (!studentId) {
      alert("Pehle student select karein (QR ya list se)");
      return;
    }
    if (!f.subject || f.obtained === "") {
      alert("Subject aur obtained marks zaroori hain");
      return;
    }
    update((st) => ({
      ...st,
      marks: [
        {
          id: "m" + Date.now(),
          memberId: studentId,
          examType: f.examType,
          testName: f.testName,
          teacher: f.teacher,
          subject: f.subject,
          total: Number(f.total) || 100,
          obtained: Number(f.obtained) || 0,
          date: todayISO(),
        },
        ...st.marks,
      ],
    }));
    set("obtained", "");
  };

  const addTestType = () => {
    if (!newTest.trim()) return;
    update((st) => ({ ...st, tests: [...new Set([...st.tests, newTest.trim()])] }));
    set("testName", newTest.trim());
    setNewTest("");
  };

  const removeMark = (id) => update((st) => ({ ...st, marks: st.marks.filter((m) => m.id !== id) }));

  const saveAnnualRemark = (text) =>
    update((st) => ({ ...st, annualRemarks: { ...st.annualRemarks, [studentId]: text } }));

  const buildReportCard = () => {
    if (!student) return;
    const rows = myMarks
      .map((m) => `<tr><td>${escapeHtml(m.subject)}</td><td>${escapeHtml(m.testName)}</td><td>${m.total}</td><td>${m.obtained}</td><td>${pct(m)}%</td><td>${gradeOf(pct(m), s)}</td><td>${resultOf(pct(m), s)}</td></tr>`)
      .join("");
    const avg = myMarks.length ? Math.round(myMarks.reduce((a, m) => a + pct(m), 0) / myMarks.length) : 0;
    const att = memberRange(s, student.id);
    setPrint({
      title: "Report Card",
      filename: `report-card-${student.id}`,
      html: `${letterhead(s.school, "Progress Report", s.school.logo)}
        <h2 class="rt">Annual / Test Report Card</h2>
        <div class="box grid2">
          <span><strong>Name:</strong> ${escapeHtml(student.name)}</span>
          <span><strong>ID:</strong> ${escapeHtml(student.id)}</span>
          <span><strong>Father:</strong> ${escapeHtml(student.father)}</span>
          <span><strong>Class:</strong> ${escapeHtml(student.klass)}</span>
          <span><strong>Attendance:</strong> ${att.pct}%</span>
          <span><strong>Date:</strong> ${prettyDate(todayISO())}</span>
        </div>
        <table><thead><tr><th>Subject</th><th>Test</th><th>Total</th><th>Obtained</th><th>%</th><th>Grade</th><th>Result</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No marks</td></tr>'}</tbody></table>
        <div class="box" style="margin-top:8px"><strong>Average:</strong> ${avg}% — ${resultOf(avg, s)}</div>
        <div class="box"><strong>Teacher's remark:</strong> ${escapeHtml(s.annualRemarks[student.id] || "—")}</div>
        <div class="sig"><div>Class Teacher</div><div>Principal</div></div>`,
    });
  };

  const buildSheet = () => {
    const rows = recent
      .map((m) => {
        const st = memberById(s, m.memberId);
        return `<tr><td>${escapeHtml(st?.id || "")}</td><td>${escapeHtml(st?.name || "")}</td><td>${escapeHtml(st?.klass || "")}</td><td>${escapeHtml(m.subject)}</td><td>${m.total}</td><td>${m.obtained}</td><td>${pct(m)}%</td><td>${resultOf(pct(m), s)}</td></tr>`;
      })
      .join("");
    setPrint({
      title: "Marks Sheet",
      filename: "marks-sheet",
      html: `${letterhead(s.school, "Marks Sheet", s.school.logo)}
        <h2 class="rt">${escapeHtml(f.testName)} — ${escapeHtml(f.subject || "All subjects")}</h2>
        <table><thead><tr><th>ID</th><th>Student</th><th>Class</th><th>Subject</th><th>Total</th><th>Obtained</th><th>%</th><th>Result</th></tr></thead><tbody>${rows || '<tr><td colspan="8">No records</td></tr>'}</tbody></table>`,
    });
  };

  return (
    <AppShell title="Tests & Marks" subtitle="Class, teacher, subject, QR entry" back>
      <div className="mt-3 card space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Test type</label>
            <select value={f.testName} onChange={(e) => set("testName", e.target.value)} className="field">
              {s.tests.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Exam</label>
            <select value={f.examType} onChange={(e) => set("examType", e.target.value)} className="field">
              <option value="Test">Test</option>
              <option value="Annual">Annual</option>
            </select>
          </div>
          <div>
            <label className="label">Class</label>
            <select value={f.klass} onChange={(e) => { set("klass", e.target.value); setStudentId(""); }} className="field">
              <option value="">All classes</option>
              {s.classes.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Total marks</label>
            <input type="number" value={f.total} onChange={(e) => set("total", e.target.value)} className="field" />
          </div>
          <div>
            <label className="label">Teacher</label>
            <input value={f.teacher} onChange={(e) => set("teacher", e.target.value)} className="field" placeholder="Teacher name" />
          </div>
          <div>
            <label className="label">Subject</label>
            <input value={f.subject} onChange={(e) => set("subject", e.target.value)} className="field" placeholder="Mathematics" />
          </div>
        </div>

        <div className="flex gap-2">
          <input value={newTest} onChange={(e) => setNewTest(e.target.value)} placeholder="Naya test type add karein" className="field flex-1" />
          <button type="button" onClick={addTestType} className="btn btn-soft shrink-0">
            <Plus size={17} />
          </button>
        </div>
      </div>

      <div className="mt-3 card">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)" }}>
            <Search size={17} className="opacity-50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / ID / walid" className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none" />
          </div>
          <button type="button" onClick={() => setScan(true)} aria-label="Scan" className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: "var(--c-brand)" }}>
            <QrCode size={20} />
          </button>
        </div>

        <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="field mt-2">
          <option value="">Student select karein</option>
          {found.map((m) => (
            <option key={m.id} value={m.id}>{m.name} — {m.klass} ({m.id})</option>
          ))}
        </select>

        <form onSubmit={saveMark} className="mt-2 flex gap-2">
          <input type="number" value={f.obtained} onChange={(e) => set("obtained", e.target.value)} placeholder="Obtained" className="field flex-1" />
          <button type="submit" className="btn btn-brand shrink-0">
            <Plus size={17} /> Save
          </button>
        </form>

        {student ? (
          <div className="mt-2 rounded-xl px-3 py-2" style={{ background: "var(--c-bg)" }}>
            <p className="text-xs font-black">{student.name} — {student.klass}</p>
            <p className="text-[11px] font-semibold text-ink/55">{myMarks.length} marks entries</p>
            <input
              defaultValue={s.annualRemarks[student.id] || ""}
              onBlur={(e) => saveAnnualRemark(e.target.value)}
              placeholder="Annual teacher remark (report card par chhapega)"
              className="field mt-1"
            />
            <button type="button" onClick={buildReportCard} className="btn btn-accent mt-2 w-full">
              <Printer size={17} /> Report card print
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex gap-2">
        <button type="button" onClick={buildSheet} className="btn btn-soft flex-1">
          <Printer size={17} /> Marks sheet
        </button>
        <button
          type="button"
          onClick={() =>
            exportCSV(
              ["ID", "Student", "Class", "Test", "Subject", "Total", "Obtained", "Percent", "Result"],
              recent.map((m) => {
                const st = memberById(s, m.memberId);
                return [st?.id || "", st?.name || "", st?.klass || "", m.testName, m.subject, m.total, m.obtained, pct(m), resultOf(pct(m), s)];
              }),
              "marks.csv"
            )
          }
          className="btn btn-soft"
        >
          <Download size={17} />
        </button>
      </div>

      <h2 className="section-title">RECENT MARKS</h2>
      <div className="space-y-2">
        {recent.length === 0 ? <p className="py-6 text-center text-sm font-semibold text-ink/50">Abhi koi marks save nahi hue.</p> : null}
        {recent.map((m) => {
          const st = memberById(s, m.memberId);
          const p = pct(m);
          return (
            <div key={m.id} className="row-item">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{st?.name || m.memberId}</p>
                <p className="text-[11px] font-semibold text-ink/55">{m.subject} • {m.testName} • {m.obtained}/{m.total}</p>
              </div>
              <span className="chip" style={{ background: "color-mix(in srgb, var(--c-brand) 12%, transparent)", color: "var(--c-brand)" }}>{p}%</span>
              <button type="button" onClick={() => removeMark(m.id)} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-lg" style={{ color: "var(--c-danger)" }}>
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Student QR scan" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}