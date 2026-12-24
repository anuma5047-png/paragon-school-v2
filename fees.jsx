import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Printer, Trash2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import { useStore, students, update, todayISO, prettyDate, monthKey, memberById } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/fees")({
  head: () => ({ meta: [{ title: "Fee Slip — Paragon Public High School" }] }),
  component: FeesPage,
});

function FeesPage() {
  const s = useStore();
  const [f, setF] = useState({ memberId: "", month: monthKey(), tuition: 3500, extra: 500, arrears: 0, paid: 0 });
  const [print, setPrint] = useState(null);
  const list = students(s);
  const total = Number(f.tuition || 0) + Number(f.extra || 0) + Number(f.arrears || 0);
  const balance = total - Number(f.paid || 0);

  const save = (e) => {
    e.preventDefault();
    if (!f.memberId) {
      alert("Student select karein");
      return;
    }
    update((st) => ({
      ...st,
      fees: [
        {
          id: "f" + Date.now(),
          ...f,
          tuition: Number(f.tuition) || 0,
          extra: Number(f.extra) || 0,
          arrears: Number(f.arrears) || 0,
          paid: Number(f.paid) || 0,
          total,
          balance,
          date: todayISO(),
        },
        ...st.fees,
      ],
    }));
    alert("Voucher save ho gaya");
  };

  const buildSlip = (v) => {
    const m = memberById(s, v.memberId);
    setPrint({
      title: "Fee Slip",
      filename: `fee-${v.memberId}-${v.month}`,
      html: `${letterhead(s.school, "Fee Slip", s.school.logo)}
        <h2 class="rt">Fee Voucher / Receipt</h2>
        <div class="box grid2">
          <span><strong>Student:</strong> ${escapeHtml(m?.name || "")}</span>
          <span><strong>ID:</strong> ${escapeHtml(v.memberId)}</span>
          <span><strong>Class:</strong> ${escapeHtml(m?.klass || "")}</span>
          <span><strong>Month:</strong> ${escapeHtml(v.month)}</span>
          <span><strong>Father:</strong> ${escapeHtml(m?.father || "")}</span>
          <span><strong>Issued:</strong> ${prettyDate(v.date)}</span>
        </div>
        <table><tbody>
          <tr><td>Monthly tuition</td><td>PKR ${v.tuition}</td></tr>
          <tr><td>Lab / exam charges</td><td>PKR ${v.extra}</td></tr>
          <tr><td>Previous arrears</td><td>PKR ${v.arrears}</td></tr>
          <tr class="tot"><td>Total payable</td><td>PKR ${v.total}</td></tr>
          <tr><td>Amount paid</td><td>PKR ${v.paid}</td></tr>
          <tr class="tot"><td>Balance</td><td>PKR ${v.balance}</td></tr>
        </tbody></table>
        <div class="sig"><div>Accountant</div><div>Principal</div></div>`,
    });
  };

  return (
    <AppShell title="Fee Slip" subtitle="Voucher issue aur receipt print" back>
      <form onSubmit={save} className="mt-3 card space-y-2">
        <div>
          <label className="label">Student</label>
          <select value={f.memberId} onChange={(e) => setF({ ...f, memberId: e.target.value })} className="field">
            <option value="">Select student</option>
            {list.map((m) => (
              <option key={m.id} value={m.id}>{m.name} — {m.klass}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Month</label>
            <input type="month" value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Tuition</label>
            <input type="number" value={f.tuition} onChange={(e) => setF({ ...f, tuition: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Lab / exam</label>
            <input type="number" value={f.extra} onChange={(e) => setF({ ...f, extra: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Arrears</label>
            <input type="number" value={f.arrears} onChange={(e) => setF({ ...f, arrears: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Paid</label>
            <input type="number" value={f.paid} onChange={(e) => setF({ ...f, paid: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Balance</label>
            <div className="field flex items-center font-black">{balance}</div>
          </div>
        </div>
        <button type="submit" className="btn btn-brand w-full">
          <Plus size={17} /> Save voucher
        </button>
      </form>

      <h2 className="section-title">VOUCHERS</h2>
      <div className="space-y-2">
        {s.fees.length === 0 ? <p className="py-6 text-center text-sm font-semibold text-ink/50">Abhi koi voucher nahi.</p> : null}
        {s.fees.map((v) => {
          const m = memberById(s, v.memberId);
          return (
            <div key={v.id} className="row-item">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{m?.name || v.memberId}</p>
                <p className="text-[11px] font-semibold text-ink/55">{v.month} • Total {v.total} • Balance {v.balance}</p>
              </div>
              <button type="button" onClick={() => buildSlip(v)} aria-label="Print" className="grid h-9 w-9 place-items-center rounded-lg" style={{ color: "var(--c-brand)" }}>
                <Printer size={16} />
              </button>
              <button type="button" onClick={() => update((st) => ({ ...st, fees: st.fees.filter((x) => x.id !== v.id) }))} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-lg" style={{ color: "var(--c-danger)" }}>
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}