import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2, Search, AlertTriangle } from "lucide-react";
import AppShell from "@/components/AppShell";
import MemberForm from "@/components/MemberForm";
import { useStore, getState, update } from "@/lib/store";

export const Route = createFileRoute("/record-manager")({
  head: () => ({ meta: [{ title: "Quick Add / Edit / Delete — Paragon Public High School" }] }),
  component: RecordManagerPage,
});

function RecordManagerPage() {
  const s = useStore();
  const [ids, setIds] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [result, setResult] = useState("");

  const list = s.members.filter((m) => !q || `${m.id} ${m.name} ${m.father} ${m.klass}`.toLowerCase().includes(q.toLowerCase()));

  const bulkDelete = () => {
    const wanted = ids
      .split(/[\n,]/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    if (!wanted.length) {
      setResult("Pehle ID likhein.");
      return;
    }
    const matched = getState().members.filter((m) => wanted.includes(String(m.id).toLowerCase()));
    if (!matched.length) {
      setResult("Koi ID match nahi hui.");
      return;
    }
    if (!confirm(`${matched.length} record delete honge:\n${matched.map((m) => m.id + " " + m.name).join("\n")}\n\nConfirm?`)) return;
    update((st) => ({ ...st, members: st.members.filter((m) => !wanted.includes(String(m.id).toLowerCase())) }));
    setResult(`${matched.length} record delete ho gaye.`);
    setIds("");
  };

  return (
    <AppShell title="Quick Add / Edit / Delete" subtitle="Record manager by ID" back>
      <div className="mt-3 card" style={{ borderColor: "var(--c-danger)" }}>
        <p className="flex items-center gap-2 text-sm font-black" style={{ color: "var(--c-danger)" }}>
          <AlertTriangle size={17} /> Bulk delete by ID
        </p>
        <textarea value={ids} onChange={(e) => setIds(e.target.value)} rows={4} placeholder={"2071\n2072\nT-015"} className="field mt-2 font-mono" />
        <button type="button" onClick={bulkDelete} className="btn btn-danger mt-2 w-full">
          <Trash2 size={17} /> Delete matching records
        </button>
        {result ? <p className="mt-2 text-xs font-bold">{result}</p> : null}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)", background: "var(--c-surface)" }}>
        <Search size={17} className="opacity-50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ID ya naam se dhundein" className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none" />
      </div>

      <div className="mt-2 space-y-2">
        {list.map((m) => (
          <button key={m.id} type="button" onClick={() => setForm(m)} className="row-item">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black">{m.name}</p>
              <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.role} • {m.klass}</p>
            </div>
            <span className="text-[11px] font-black" style={{ color: "var(--c-brand)" }}>Edit</span>
          </button>
        ))}
      </div>

      <MemberForm open={!!form} member={form} mode={form?.role === "STUDENT" ? "STUDENT" : "STAFF"} onClose={() => setForm(null)} />
    </AppShell>
  );
}