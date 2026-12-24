import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import QrScanner from "@/components/QrScanner";
import MemberDetail from "@/components/MemberDetail";
import { useStore, getState, memberById } from "@/lib/store";

export const Route = createFileRoute("/qr-search")({
  head: () => ({ meta: [{ title: "QR Search — Paragon Public High School" }] }),
  component: QrSearchPage,
});

function QrSearchPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState("");
  const [scan, setScan] = useState(false);

  const ql = q.trim().toLowerCase();
  const list = s.members.filter((m) => `${m.id} ${m.name} ${m.father} ${m.klass}`.toLowerCase().includes(ql));
  const member = sel ? s.members.find((m) => m.id === sel) : null;

  const onScan = (code) => {
    const m = memberById(getState(), code);
    if (!m) return { status: "bad", name: code, msg: "Record nahi mila" };
    setSel(m.id);
    setQ(m.name);
    return { status: "ok", name: m.name, detail: `${m.id} • ${m.klass}`, msg: "Poori detail khul gayi" };
  };

  return (
    <AppShell title="QR Search" subtitle="Scan karein — poori history aur print" back>
      <div className="mt-3 card">
        <button type="button" onClick={() => setScan(true)} className="btn btn-brand w-full">
          <QrCode size={19} /> QR Scan se search karein
        </button>

        <div className="mt-2 flex items-center gap-2 rounded-xl border px-3" style={{ borderColor: "var(--c-line)" }}>
          <Search size={17} className="opacity-50" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ya naam / ID likhein"
            className="h-11 w-full bg-transparent text-sm font-semibold focus:outline-none"
          />
        </div>

        <select value={sel} onChange={(e) => setSel(e.target.value)} className="field mt-2">
          <option value="">Member select karein ({list.length})</option>
          {list.map((m) => (
            <option key={m.id} value={m.id}>{m.name} — {m.klass} ({m.id})</option>
          ))}
        </select>
      </div>

      {member ? (
        <MemberDetail member={member} />
      ) : (
        <p className="mt-6 px-3 text-center text-sm font-semibold text-ink/50">
          QR card scan karein ya naam likh kar member chunein — attendance report, test history, teacher opinions aur print sab yahan aa jayenge.
        </p>
      )}

      <QrScanner open={scan} onClose={() => setScan(false)} onScan={onScan} title="QR search" />
    </AppShell>
  );
}