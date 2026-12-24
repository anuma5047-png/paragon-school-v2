import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, Download } from "lucide-react";
import AppShell from "@/components/AppShell";
import PrintPreview from "@/components/PrintPreview";
import { useStore, monthKey, salaryFor, staff, update, exportCSV } from "@/lib/store";
import { letterhead, escapeHtml } from "@/lib/print";

export const Route = createFileRoute("/salary")({
  head: () => ({ meta: [{ title: "Salary — Paragon Public High School" }] }),
  component: SalaryPage,
});

function SalaryPage() {
  const s = useStore();
  const [month, setMonth] = useState(monthKey());
  const [print, setPrint] = useState(null);
  const list = staff(s);
  const rows = list.map((m) => ({ m, c: salaryFor(s, m, month) }));
  const total = rows.reduce((a, x) => a + x.c.payable, 0);

  const setSalary = (id, value) =>
    update((st) => ({ ...st, members: st.members.map((m) => (m.id === id ? { ...m, salary: Number(value) || 0 } : m)) }));

  const buildPrint = () => {
    const tr = rows
      .map((x, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(x.m.id)}</td><td>${escapeHtml(x.m.name)}</td><td>${escapeHtml(x.m.klass)}</td><td>${x.m.salary || 0}</td><td>${Math.round(x.c.perDay)}</td><td>${x.c.present}</td><td>${x.c.late}</td><td>${x.c.leave}</td><td>${x.c.absent}</td><td>${x.c.paidDays}</td><td><strong>${x.c.payable}</strong></td></tr>`)
      .join("");
    setPrint({
      title: "Salary Sheet",
      filename: `salary-${month}`,
      html: `${letterhead(s.school, "Salary Sheet", s.school.logo)}
        <h2 class="rt">Month: ${escapeHtml(month)}</h2>
        <p class="small">Formula: monthly salary ÷ 26 × paid days. Late 3 = 1 day cut. Leave / absent din ki pay nahi.</p>
        <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Dept</th><th>Salary</th><th>Per day</th><th>P</th><th>L</th><th>Lv</th><th>A</th><th>Paid days</th><th>Payable</th></tr></thead><tbody>${tr}</tbody>
        <tfoot><tr class="tot"><td colspan="11">Total Payable</td><td>PKR ${total}</td></tr></tfoot></table>
        <div class="sig"><div>Accountant</div><div>Principal</div></div>`,
    });
  };

  const exportCsv = () =>
    exportCSV(
      ["ID", "Name", "Dept", "Salary", "PerDay", "Present", "Late", "Leave", "Absent", "PaidDays", "Payable"],
      rows.map((x) => [x.m.id, x.m.name, x.m.klass, x.m.salary || 0, Math.round(x.c.perDay), x.c.present, x.c.late, x.c.leave, x.c.absent, x.c.paidDays, x.c.payable]),
      `salary-${month}.csv`
    );

  return (
    <AppShell title="Salary" subtitle="Attendance linked payroll (÷26)" back>
      <div className="mt-3 card">
        <label className="label">Month</label>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="field" />
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={buildPrint} className="btn btn-brand flex-1">
            <Printer size={17} /> Print salary sheet
          </button>
          <button type="button" onClick={exportCsv} className="btn btn-soft">
            <Download size={17} />
          </button>
        </div>
        <p className="mt-2 text-center text-xs font-black">Total payable: PKR {total.toLocaleString()}</p>
      </div>

      <div className="mt-3 space-y-2">
        {rows.map(({ m, c }) => (
          <div key={m.id} className="card">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">{m.name}</p>
                <p className="text-[11px] font-semibold text-ink/55">{m.id} • {m.klass}</p>
              </div>
              <input
                type="number"
                value={m.salary || 0}
                onChange={(e) => setSalary(m.id, e.target.value)}
                className="field w-28 text-right text-sm"
                aria-label="Monthly salary"
              />
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1 text-center text-[11px] font-black">
              <Cell label="Per day" value={Math.round(c.perDay)} />
              <Cell label="P" value={c.present} color="var(--c-ok)" />
              <Cell label="L" value={c.late} color="var(--c-warn)" />
              <Cell label="Lv" value={c.leave} color="#a16207" />
              <Cell label="A" value={c.absent} color="var(--c-danger)" />
            </div>
            <div className="mt-2 flex items-center justify-between rounded-xl px-3 py-2" style={{ background: "var(--c-bg)" }}>
              <span className="text-[11px] font-black text-ink/60">Paid days {c.paidDays} / 26</span>
              <span className="text-base font-black" style={{ color: "var(--c-brand)" }}>PKR {c.payable.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      <PrintPreview open={!!print} onClose={() => setPrint(null)} title={print?.title} html={print?.html} filename={print?.filename} />
    </AppShell>
  );
}

function Cell({ label, value, color }) {
  return (
    <div className="rounded-lg py-1" style={{ background: "var(--c-bg)" }}>
      <p className="text-[10px] uppercase text-ink/45">{label}</p>
      <p style={{ color: color || "var(--c-ink)" }}>{value}</p>
    </div>
  );
}