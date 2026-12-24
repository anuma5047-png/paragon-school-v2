import { useState } from "react";
import { Plus, Search, Download, Printer, Users, Phone } from "lucide-react";
import { useStore, students, staff, exportMembersCSV } from "@/lib/store";
import MemberForm from "@/components/MemberForm";
import PrintPreview from "@/components/PrintPreview";
import { letterhead, escapeHtml } from "@/lib/print";

export default function MemberList({ mode = "STUDENT" }) {
  const s = useStore();
  const [q, setQ] = useState("");
  const [klass, setKlass] = useState("ALL");
  const [form, setForm] = useState(null);
  const [print, setPrint] = useState(null);

  const isStudent = mode === "STUDENT";
  const base = isStudent ? students(s) : staff(s);
  const groups = Array.from(new Set(base.map((m) => m.klass).filter(Boolean))).sort();
  const list = base
    .filter((m) => klass === "ALL" || m.klass === klass)
    .filter((m) => !q || `${m.id} ${m.name} ${m.father} ${m.klass} ${m.phones}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => String(a.klass || "").localeCompare(String(b.klass || "")) || String(a.name).localeCompare(String(b.name)));

  const buildPrint = () => {
    const rows = list
      .map(
        (m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.father)}</td><td>${escapeHtml(m.klass)}</td><td>${escapeHtml(m.phones)}</td></tr>`
      )
      .join("");
    const html = `${letterhead(s.school, isStudent ? "Student List" : "Staff List", s.school.logo)}
      <h2 class="rt">${isStudent ? "Student Directory" : "Teachers &amp; Staff Directory"}${klass !== "ALL" ? " — " + escapeHtml(klass) : ""}</h2>
      <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Father / Husband</th><th>Class / Dept</th><th>Mobile</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="foot"><span>Total: ${list.length}</span><span>Signature: ____________________</span></div>`;
    setPrint({ title: isStudent ? "Student List" : "Staff List", html, filename: isStudent ? "students" : "staff" });
  };

  return (
    <div className="pt-3">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)", background: "var(--c-surface)" }}>
          <Search size={17} className="opacity-50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam, ID ya walid ka naam" className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none" />
        </div>
        <button type="button" onClick={() => setForm({})} aria-label="Add" className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: "var(--c-brand)" }}>
          <Plus size={22} />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => setKlass("ALL")} className="chip shrink-0" style={chipStyle(klass === "ALL")}>
          {isStudent ? "All Classes" : "All Staff"}
        </button>
        {groups.map((g) => (
          <button key={g} type="button" onClick={() => setKlass(g)} className="chip shrink-0" style={chipStyle(klass === g)}>
            {g}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink/55">{list.length} record</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => exportMembersCSV(list, `${isStudent ? "students" : "staff"}.csv`)} className="flex items-center gap-1 text-xs font-black" style={{ color: "var(--c-brand)" }}>
            <Download size={14} /> CSV
          </button>
          <button type="button" onClick={buildPrint} className="flex items-center gap-1 text-xs font-black" style={{ color: "var(--c-brand)" }}>
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      <div className="mt-2 space-y-2">
        {list.length === 0 ? (
          <div className="card text-center">
            <Users className="mx-auto opacity-30" />
            <p className="mt-2 text-sm font-bold">Koi record nahi mila</p>
            <p className="text-xs text-ink/55">Naya add karein ya CSV import karein (Settings).</p>
          </div>
        ) : (
          list.map((m) => (
            <button key={m.id} type="button" onClick={() => setForm(m)} className="row-item">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
                {m.photo ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : <Users size={20} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-black" style={{ color: isStudent ? "var(--c-ink)" : "var(--c-danger)" }}>{m.name}</p>
                <p className="truncate text-xs font-semibold text-ink/60">{m.father}</p>
                <p className="truncate text-[11px] font-bold" style={{ color: "var(--c-ok)" }}>{m.klass}</p>
                {m.phones ? (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-ink/50">
                    <Phone size={11} /> {m.phones}
                  </p>
                ) : null}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] font-black uppercase text-ink/45">{isStudent ? "Roll" : m.role}</p>
                <p className="text-xs font-extrabold">{isStudent ? m.id : m.id}</p>
              </div>
            </button>
          ))
        )}
      </div>

      <MemberForm open={!!form} member={form} mode={mode} onClose={() => setForm(null)} />
      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </div>
  );
}

function chipStyle(active) {
  return active
    ? { background: "var(--c-brand)", color: "#fff" }
    : { background: "var(--c-surface)", color: "var(--c-ink)", border: "1px solid var(--c-line)" };
}