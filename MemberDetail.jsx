import { useState } from "react";
import { Printer, Users, CalendarDays, FileText, MessageSquare, MapPin } from "lucide-react";
import PrintPreview from "@/components/PrintPreview";
import { useStore, memberRange, gradeOf, prettyDate, todayISO } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export default function MemberDetail({ member }) {
  const s = useStore();
  const [print, setPrint] = useState(null);

  const att = memberRange(s, member.id);
  const marks = s.marks.filter((m) => m.memberId === member.id);
  const opinions = s.opinions.filter((o) => o.studentId === member.id);
  const visits = s.visits.map((v) => ({ ...v, status: s.visitMarks[v.id]?.[member.id] || "—" }));
  const dayKeys = Object.keys(s.attendance)
    .filter((d) => s.attendance[d]?.[member.id])
    .sort()
    .reverse();
  const days = dayKeys.slice(0, 15);
  const avg = marks.length ? Math.round(marks.reduce((a, m) => a + (m.obtained / (m.total || 1)) * 100, 0) / marks.length) : 0;

  const buildReport = () => {
    const dayRows = dayKeys
      .map((d) => {
        const a = s.attendance[d][member.id];
        return `<tr><td>${prettyDate(d)}</td><td>${escapeHtml(a.status)}</td><td>${escapeHtml(a.time)}</td><td>${escapeHtml(a.via)}</td></tr>`;
      })
      .join("");
    const markRows = marks
      .map((m) => {
        const pct = Math.round((m.obtained / (m.total || 1)) * 100);
        return `<tr><td>${escapeHtml(m.testName)}</td><td>${escapeHtml(m.subject)}</td><td>${escapeHtml(m.teacher)}</td><td>${m.total}</td><td>${m.obtained}</td><td>${pct}%</td><td>${gradeOf(pct, s)}</td></tr>`;
      })
      .join("");
    const opRows = opinions
      .map((o) => `<tr><td>${escapeHtml(o.date)}</td><td>${escapeHtml(o.teacher)}</td><td>${escapeHtml(o.condition)}</td><td>${escapeHtml(o.remarks)}</td></tr>`)
      .join("");
    const visitRows = visits.map((v) => `<tr><td>${escapeHtml(v.authority)}</td><td>${prettyDate(v.date)}</td><td>${escapeHtml(v.status)}</td></tr>`).join("");

    setPrint({
      title: `${member.name} — Complete Record`,
      filename: `record-${member.id}`,
      html: `${letterhead(s.school, "Complete Record", s.school.logo)}
        <h2 class="rt">${escapeHtml(member.name)} — ${escapeHtml(member.klass)}</h2>
        <div class="box grid2">
          <span><strong>ID:</strong> ${escapeHtml(member.id)}</span>
          <span><strong>Role:</strong> ${escapeHtml(member.role)}</span>
          <span><strong>Father:</strong> ${escapeHtml(member.father)}</span>
          <span><strong>Phone:</strong> ${escapeHtml(member.phones)}</span>
          <span><strong>DOB:</strong> ${escapeHtml(member.dob)}</span>
          <span><strong>Address:</strong> ${escapeHtml(member.address)}</span>
        </div>
        <h3 class="st">Attendance Report</h3>
        <div class="box">Present ${att.present} • Late ${att.late} • Leave ${att.leave} • Absent ${att.absent} • Percentage ${att.pct}%</div>
        <table><thead><tr><th>Date</th><th>Status</th><th>Time</th><th>Mode</th></tr></thead><tbody>${dayRows || '<tr><td colspan="4">No attendance</td></tr>'}</tbody></table>
        <h3 class="st">Test History</h3>
        <table><thead><tr><th>Test</th><th>Subject</th><th>Teacher</th><th>Total</th><th>Obtained</th><th>%</th><th>Grade</th></tr></thead><tbody>${markRows || '<tr><td colspan="7">No tests</td></tr>'}</tbody></table>
        <p class="small">Average: ${avg}%</p>
        <h3 class="st">Teacher Opinions</h3>
        <table><thead><tr><th>Date</th><th>Teacher</th><th>Condition</th><th>Remarks</th></tr></thead><tbody>${opRows || '<tr><td colspan="4">No remarks</td></tr>'}</tbody></table>
        <h3 class="st">Annual Visits</h3>
        <table><thead><tr><th>Visit</th><th>Date</th><th>Status</th></tr></thead><tbody>${visitRows || '<tr><td colspan="3">No visits</td></tr>'}</tbody></table>
        <h3 class="st">Annual Remark</h3><div class="box">${escapeHtml(s.annualRemarks[member.id] || "—")}</div>
        <div class="sig"><div>Class Teacher</div><div>Principal</div></div>`,
    });
  };

  return (
    <>
      <div className="mt-3 card" style={{ borderColor: "var(--c-brand)", borderWidth: 2 }}>
        <div className="flex items-start gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
            {member.photo ? <img src={member.photo} alt="" className="h-full w-full object-cover" /> : <Users size={24} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-black">{member.name}</p>
            <p className="text-[11px] font-semibold text-ink/55">
              {member.id} • {member.klass} • {member.role}
            </p>
            <p className="text-[11px] font-semibold text-ink/55">{member.father} • {member.phones}</p>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
          <Cell label="Present" value={att.present} />
          <Cell label="Late" value={att.late} />
          <Cell label="Leave" value={att.leave} />
          <Cell label="Absent" value={att.absent} />
        </div>
        <p className="mt-2 text-center text-sm font-black" style={{ color: "var(--c-brand)" }}>
          Attendance {att.pct}% • Tests {marks.length} • Average {avg}%
        </p>

        <button type="button" onClick={buildReport} className="btn btn-brand mt-2 w-full">
          <Printer size={17} /> Poori report print / PDF / JPG
        </button>
      </div>

      <h2 className="section-title"><CalendarDays size={13} className="mr-1 inline" /> Attendance Report</h2>
      <div className="card space-y-1">
        {days.length === 0 ? <p className="py-2 text-center text-xs font-bold text-ink/45">Abhi attendance record nahi.</p> : null}
        {days.map((d) => {
          const a = s.attendance[d][member.id];
          return (
            <div key={d} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold" style={{ background: "var(--c-bg)" }}>
              <span>{prettyDate(d)}</span>
              <span className="text-ink/50">{a.time} • {a.via}</span>
              <span style={{ color: a.status === "Present" ? "var(--c-ok)" : a.status === "Absent" ? "var(--c-danger)" : "var(--c-warn)" }}>{a.status}</span>
            </div>
          );
        })}
        {dayKeys.length > days.length ? <p className="pt-1 text-[11px] font-bold text-ink/45">+ {dayKeys.length - days.length} purane din print mein shamil hain</p> : null}
      </div>

      <h2 className="section-title"><FileText size={13} className="mr-1 inline" /> Test History</h2>
      <div className="card space-y-1">
        {marks.length === 0 ? <p className="py-2 text-center text-xs font-bold text-ink/45">Koi test record nahi.</p> : null}
        {marks.slice().reverse().map((m) => {
          const pct = Math.round((m.obtained / (m.total || 1)) * 100);
          return (
            <div key={m.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold" style={{ background: "var(--c-bg)" }}>
              <span className="min-w-0 flex-1 truncate">{m.subject} — {m.testName}</span>
              <span>{m.obtained}/{m.total} • {pct}% • {gradeOf(pct, s)}</span>
            </div>
          );
        })}
      </div>

      <h2 className="section-title"><MessageSquare size={13} className="mr-1 inline" /> Teacher Opinions</h2>
      <div className="card space-y-1">
        {opinions.length === 0 ? <p className="py-2 text-center text-xs font-bold text-ink/45">Koi teacher opinion nahi.</p> : null}
        {opinions.map((o) => (
          <div key={o.id} className="rounded-lg px-2 py-1.5 text-xs" style={{ background: "var(--c-bg)" }}>
            <p className="font-black">{o.teacher} <span className="font-semibold text-ink/50">({o.condition})</span></p>
            <p className="font-semibold text-ink/70">{o.remarks}</p>
          </div>
        ))}
      </div>

      <h2 className="section-title"><MapPin size={13} className="mr-1 inline" /> Annual Visits</h2>
      <div className="card space-y-1">
        {visits.length === 0 ? <p className="py-2 text-center text-xs font-bold text-ink/45">Koi visit record nahi.</p> : null}
        {visits.map((v) => (
          <div key={v.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold" style={{ background: "var(--c-bg)" }}>
            <span className="truncate">{v.authority}</span>
            <span className="text-ink/50">{prettyDate(v.date)}</span>
            <span>{v.status}</span>
          </div>
        ))}
        <p className="pt-1 text-[11px] font-bold text-ink/55">Annual remark: {s.annualRemarks[member.id] || "—"}</p>
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </>
  );
}

function Cell({ label, value }) {
  return (
    <div className="rounded-lg py-1.5" style={{ background: "var(--c-bg)" }}>
      <p className="text-[10px] font-black uppercase text-ink/45">{label}</p>
      <p className="text-base font-black">{value}</p>
    </div>
  );
}