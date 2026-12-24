import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, GraduationCap, ArrowUpCircle } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useStore, addClass, deleteClass, update, students } from "@/lib/store";

export const Route = createFileRoute("/classes")({
  head: () => ({ meta: [{ title: "Classes — Paragon Public High School" }] }),
  component: ClassesPage,
});

function ClassesPage() {
  const s = useStore();
  const [name, setName] = useState("");
  const list = students(s);

  const add = (e) => {
    e.preventDefault();
    const res = addClass(name);
    if (!res.ok) {
      alert(res.msg);
      return;
    }
    setName("");
  };

  const promote = () => {
    if (!confirm("Sab classes ko agla class mein promote karein? (10th walay nikal jayenge)")) return;
    update((st) => {
      const order = st.classes.map((c) => c.name);
      const members = st.members.map((m) => {
        if (m.role !== "STUDENT") return m;
        const i = order.indexOf(m.klass);
        if (i < 0 || i === order.length - 1) return { ...m, klass: i === order.length - 1 ? "Passed Out" : m.klass };
        return { ...m, klass: order[i + 1] };
      });
      return { ...st, members };
    });
  };

  return (
    <AppShell title="Classes" subtitle="Class add / delete aur promotion" back>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nayi class ka naam (e.g. Class 6)" className="field flex-1" />
        <button type="submit" className="btn btn-brand shrink-0">
          <Plus size={18} /> Add
        </button>
      </form>

      <div className="mt-3 space-y-2">
        {s.classes.map((c) => {
          const count = list.filter((m) => m.klass === c.name).length;
          return (
            <div key={c.id} className="row-item">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
                <GraduationCap size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{c.name}</p>
                <p className="text-[11px] font-semibold text-ink/55">{count} students</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (count > 0) {
                    alert("Pehle is class ke students ko doosri class mein shift karein.");
                    return;
                  }
                  if (confirm(`${c.name} delete karein?`)) deleteClass(c.id);
                }}
                aria-label="Delete class"
                className="grid h-10 w-10 place-items-center rounded-lg"
                style={{ background: "color-mix(in srgb, var(--c-danger) 12%, transparent)", color: "var(--c-danger)" }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          );
        })}
      </div>

      <button type="button" onClick={promote} className="btn btn-soft mt-4 w-full">
        <ArrowUpCircle size={18} /> Promote All Classes (1 click)
      </button>
    </AppShell>
  );
}