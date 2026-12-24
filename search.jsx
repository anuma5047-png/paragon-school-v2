import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, QrCode, Printer, Users, CheckSquare } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import PrintPreview from "@/components/PrintPreview";
import { useStore, getState, memberById, students, staff, memberRange, ageOf, todayISO, prettyDate } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/search")({
  head: () => ({ meta: [{ title: "Search & Checklist — Paragon Public High School" }] }),
  component: SearchPage,
});

function commentFor(s, student, att, marks, opinions) {
  const avg = marks.length ? Math.round(marks.reduce((a, m) => a + (m.obtained / (m.total || 1)) * 100, 0) / marks.length) : null;
  const parts = [];
  if (att.pct >= 90) parts.push("Hazri bohat achi hai");
  else if (att.pct >= 75) parts.push("Hazri theek hai");
  else parts.push(`Hazri kam hai (${att.pct}%), daily attendance zaroori hai`);
  if (avg === null) parts.push("abhi test ka record nahi hai");
  else if (avg >= 75) parts.push(`tests mein behtareen performance (${avg}%)`);
  else if (avg >= 50) parts.push(`tests mein behtar performance ki zaroorat hai (${avg}%)`);
  else parts.push(`tests mein mehnat zaroori hai (${avg}%)`);
  if (opinions.length) parts.push(`teacher remark: ${opinions[opinions.length - 1].remarks}`);
  return `${student.name} ke walidain ke liye: ${parts.join(", ")}.`;
}

function SearchPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [klass, setKlass] = useState("ALL");
  const [scan, setScan] = useState(false);
  const [sel, setSel] = useState("");
  const [show, setShow] = useState({ att: true, tests: true, opinion: true, visits: true, annual: true });
  const [print, setPrint] = useState(null);
  const [maxAge, setMaxAge] = useState(10);
  const [picked, setPicked] = useState([]);

  const list = students(s);
  const depts = Array.from(new Set(staff(s).map((m) => m.klass).filter(Boolean))).filter((d) => !s.classes.some((c) => c.name === d));
  const ql = q.trim().toLowerCase();
  const matched = s.members.filter((m) => `${m.id} ${m.name} ${m.father} ${m.klass} ${m.role}`.toLowerCase().includes(ql));
  const found = klass === "ALL" ? matched : matched.filter((m) => m.klass === klass);
  const classOrder = [...s.classes.map((c) => c.name), ...depts];
  const groups = classOrder.map((name) => ({ name, items: found.filter((m) => m.klass === name) })).filter((g) => g.items.length);
  const stray = found.filter((m) => !classOrder.includes(m.klass));
  if (stray.length) groups.push({ name: "Other", items: stray });
  const student = sel ? memberById(s, sel) : null;
  const att = student ? memberRange(s, student.id) : null;
  const marks = student ? s.marks.filter((m) => m.memberId === student.id) : [];
  const opinions = student ? s.opinions.filter((o) => o.studentId === student.id) : [];
  const visits = student
    ? s.visits.map((v) => ({ ...v, status: s.visitMarks[v.id]?.[student.id] || "—" }))
    : [];

  const onScan = (code) => {
    const m = memberById(getState(), code);
    if (!m) return { status: "bad", name: code, msg: "Record nahi mila" };
    setSel(m.id);
    setQ(m.name);
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: "Record khul gaya" };
  };

  const buildParentReport = () => {
    if (!student) return;
    const avg = marks.length ? Math.round(marks.reduce((a, m) => a + (m.obtained / (m.total || 1)) * 100, 0) / marks.length) : 0;
    const markRows = marks.map((m) => `<tr><td>${escapeHtml(m.testName)}</td><td>${escapeHtml(m.subject)}</td><td>${m.total}</td><td>${m.obtained}</td><td>${Math.round((m.obtained / (m.total || 1)) * 100)}%</td></tr>`).join("");
    const visitRows = visits.map((v) => `<tr><td>${escapeHtml(v.authority)}</td><td>${prettyDate(v.date)}</td><td>${escapeHtml(v.status)}</td></tr>`).join("");
    setPrint({
      title: "Parent Report",
      filename: `parent-report-${student.id}`,
      html: `${letterhead(s.school, "Parent Report", s.school.logo)}
        <h2 class="rt">${escapeHtml(student.name)} — ${escapeHtml(student.klass)}</h2>
        <div class="box grid2">
          <span><strong>ID:</strong> ${escapeHtml(student.id)}</span>
          <span><strong>Father:</strong> ${escapeHtml(student.father)}</span>
          <span><strong>Attendance:</strong> ${att.pct}%</span>
          <span><strong>Absent %:</strong> ${100 - att.pct}%</span>
        </div>
        ${show.att ? `<h3 class="st">Attendance</h3><div class="box">Present ${att.present} • Late ${att.late} • Leave ${att.leave} • Absent ${att.absent} • Percentage ${att.pct}%</div>` : ""}
        ${show.tests ? `<h3 class="st">Test Results</h3><table><thead><tr><th>Test</th><th>Subject</th><th>Total</th><th>Obtained</th><th>%</th></tr></thead><tbody>${markRows || '<tr><td colspan="5">No tests</td></tr>'}</tbody></table><p class="small">Average: ${avg}%</p>` : ""}
        ${show.opinion ? `<h3 class="st">Teacher Opinion</h3>${opinions.length ? opinions.map((o) => `<div class="box"><strong>${escapeHtml(o.teacher)}</strong> (${escapeHtml(o.condition)}): ${escapeHtml(o.remarks)}</div>`).join("") : '<div class="box">No remarks</div>'}` : ""}
        ${show.visits ? `<h3 class="st">Annual Visits</h3><table><thead><tr><th>Visit</th><th>Date</th><th>Status</th></tr></thead><tbody>${visitRows || '<tr><td colspan="3">No visits</td></tr>'}</tbody></table>` : ""}
        ${show.annual ? `<h3 class="st">Annual Remark</h3><div class="box">${escapeHtml(s.annualRemarks[student.id] || "—")}</div>` : ""}
        <div class="box" style="margin-top:8px"><strong>Auto comment:</strong> ${escapeHtml(commentFor(s, student, att, marks, opinions))}</div>
        <div class="sig"><div>Class Teacher</div><div>Principal</div></div>`,
    });
  };

  const buildClassList = () => {
    const blocks = groups
      .map(
        (g) => `<h3 class="st">${escapeHtml(g.name)} (${g.items.length})</h3>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Father</th><th>Role</th><th>Phone</th></tr></thead><tbody>
        ${g.items
          .map((m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.father)}</td><td>${escapeHtml(m.role)}</td><td>${escapeHtml(m.phones)}</td></tr>`)
          .join("")}
        </tbody></table>`
      )
      .join("");
    setPrint({
      title: "Class wise list",
      filename: "class-wise-list",
      html: `${letterhead(s.school, "Class wise member list", s.school.logo)}
        <h2 class="rt">${klass === "ALL" ? "All classes + staff" : escapeHtml(klass)}</h2>
        ${blocks || '<div class="box">No records</div>'}
        <div class="foot"><span>Total: ${found.length}</span><span>${prettyDate(todayISO())}</span></div>`,
    });
  };

  const ageList = list
    .map((m) => ({ m, age: ageOf(m.dob) }))
    .filter((x) => x.age !== null && x.age <= Number(maxAge))
    .sort((a, b) => a.age - b.age);

  const buildAgeReport = () => {
    const chosen = picked.length ? ageList.filter((x) => picked.includes(x.m.id)) : ageList;
    const rows = chosen
      .map((x, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(x.m.id)}</td><td>${escapeHtml(x.m.name)}</td><td>${escapeHtml(x.m.father)}</td><td>${escapeHtml(x.m.klass)}</td><td>${escapeHtml(x.m.dob || "")}</td><td>${x.age}</td></tr>`)
      .join("");
    setPrint({
      title: "Age List",
      filename: `age-list-under-${maxAge}`,
      html: `${letterhead(s.school, "Age Wise List", s.school.logo)}
        <h2 class="rt">Students up to ${maxAge} years</h2>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Father</th><th>Class</th><th>DOB</th><th>Age</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No records</td></tr>'}</tbody></table>
        <div class="foot"><span>Total: ${chosen.length}</span><span>${prettyDate(todayISO())}</span></div>`,
    });
  };

  return (
    <AppShell title="Search & Checklist" subtitle="Class wise list, parent report, age list" back>
      <div className="mt-3 card">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)" }}>
            <Search size={17} className="opacity-50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / ID / class / walid" className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none" />
          </div>
          <button type="button" onClick={() => setScan(true)} aria-label="Scan" className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: "var(--c-brand)" }}>
            <QrCode size={20} />
          </button>
        </div>
        <select value={klass} onChange={(e) => setKlass(e.target.value)} className="field mt-2">
          <option value="ALL">All classes + staff ({matched.length})</option>
          {s.classes.map((c) => (
            <option key={c.id} value={c.name}>{c.name} ({matched.filter((m) => m.klass === c.name).length})</option>
          ))}
          {depts.map((d) => (
            <option key={d} value={d}>{d} — staff ({matched.filter((m) => m.klass === d).length})</option>
          ))}
        </select>

        <select value={sel} onChange={(e) => setSel(e.target.value)} className="field mt-2">
          <option value="">Member select karein ({found.length})</option>
          {found.map((m) => (
            <option key={m.id} value={m.id}>{m.name} — {m.klass} ({m.id})</option>
          ))}
        </select>

        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-bold">
          {[
            ["att", "Attendance %"],
            ["tests", "Test history"],
            ["opinion", "Teacher opinion"],
            ["visits", "Visit attendance"],
            ["annual", "Annual remark"],
          ].map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ background: "var(--c-bg)" }}>
              <input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} />
              {label}
            </label>
          ))}
        </div>
      </div>

      {student ? (
        <div className="mt-3 card" style={{ borderColor: "var(--c-brand)", borderWidth: 2 }}>
          <div className="flex items-start gap-2">
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
              {student.photo ? <img src={student.photo} alt="" className="h-full w-full object-cover" /> : <Users size={20} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-black">{student.name}</p>
              <p className="text-[11px] font-semibold text-ink/55">{student.id} • {student.klass} • {student.father}</p>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <Stat label="Attendance" value={`${att.pct}%`} />
            <Stat label="Absent" value={`${att.absent}`} />
            <Stat label="Tests" value={`${marks.length}`} />
          </div>

          <p className="mt-2 rounded-xl px-3 py-2 text-[11px] font-semibold" style={{ background: "var(--c-bg)" }}>
            {commentFor(s, student, att, marks, opinions)}
          </p>

          {marks.length ? (
            <div className="mt-2 space-y-1">
              {marks.slice(0, 6).map((m) => (
                <div key={m.id} className="flex items-center justify-between text-[11px] font-bold">
                  <span className="truncate">{m.subject} — {m.testName}</span>
                  <span>{m.obtained}/{m.total}</span>
                </div>
              ))}
            </div>
          ) : null}

          <button type="button" onClick={buildParentReport} className="btn btn-brand mt-2 w-full">
            <Printer size={17} /> Parent report print / PDF
          </button>
        </div>
      ) : null}

      <h2 className="section-title">AGE WISE LIST</h2>
      <div className="card">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="label">Max age (years)</label>
            <input type="number" min="1" max="25" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="field" />
          </div>
          <button type="button" onClick={buildAgeReport} className="btn btn-accent shrink-0">
            <Printer size={17} /> Print list
          </button>
        </div>
        <p className="mt-1 text-[11px] font-bold text-ink/55">{ageList.length} students • tick karke sirf chune hue print karein</p>
        <div className="mt-1 max-h-64 space-y-1 overflow-y-auto">
          {ageList.map((x) => (
            <label key={x.m.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-bold" style={{ background: "var(--c-bg)" }}>
              <input
                type="checkbox"
                checked={picked.includes(x.m.id)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, x.m.id] : p.filter((id) => id !== x.m.id)))}
              />
              <span className="flex-1 truncate">{x.m.name} <span className="text-ink/50">({x.m.klass})</span></span>
              <span>{x.age} yrs</span>
            </label>
          ))}
          {ageList.length === 0 ? <p className="py-3 text-center text-xs font-bold text-ink/45">Is age tak koi student nahi. DOB bharein.</p> : null}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink/55">
          <CheckSquare size={13} className="mr-1 inline" />
          {found.length} members • {groups.length} class groups
        </p>
        <button type="button" onClick={buildClassList} className="btn btn-soft min-h-9 shrink-0 px-3 text-xs">
          <Printer size={15} /> List print
        </button>
      </div>

      {groups.map((g) => (
        <div key={g.name}>
          <h2 className="section-title">
            {g.name} <span className="text-ink/45">({g.items.length})</span>
          </h2>
          <div className="space-y-2">
            {g.items.map((m) => (
              <button key={m.id} type="button" onClick={() => setSel(m.id)} className="row-item">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black">
                    {m.name}
                    {m.role !== "STUDENT" ? (
                      <span className="chip ml-1.5" style={{ background: "var(--c-bg)", color: "var(--c-brand)" }}>{m.role}</span>
                    ) : null}
                  </p>
                  <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass} • {m.father}</p>
                </div>
                <span className="text-[11px] font-black" style={{ color: "var(--c-brand)" }}>{memberRange(s, m.id).pct}%</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {found.length === 0 ? <p className="py-6 text-center text-xs font-bold text-ink/45">Koi record nahi mila.</p> : null}

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="Member QR search" />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg py-1.5" style={{ background: "var(--c-bg)" }}>
      <p className="text-[10px] font-black uppercase text-ink/45">{label}</p>
      <p className="text-base font-black">{value}</p>
    </div>
  );
}