import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Users, GraduationCap, CalendarDays, QrCode, ClipboardCheck, History, PieChart,
  FileText, Search, MapPin, Wallet, MessageSquare, CreditCard, Settings as SettingsIcon,
  Database, TrendingUp,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useStore, todayISO, prettyDate, statsFor, students, staff } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Paragon Public High School" },
      { name: "description", content: "Offline school management: attendance, QR scan, marks, salary, reports." },
    ],
  }),
  component: HomePage,
});

const SECTIONS = [
  {
    title: "STUDENTS",
    items: [{ label: "Students", to: "/students", icon: Users }],
  },
  {
    title: "CLASSES / TIME TABLE",
    items: [
      { label: "Classes", to: "/classes", icon: GraduationCap },
      { label: "Time Table", to: "/timetable", icon: CalendarDays },
    ],
  },
  {
    title: "ATTENDANCES",
    items: [
      { label: "Mark Attendance", to: "/attendance", icon: QrCode },
      { label: "View / Update Attendance", to: "/attendance-view", icon: ClipboardCheck },
      { label: "Attendance History", to: "/attendance-history", icon: History },
      { label: "Present / Leave / Absent Count", to: "/attendance-history", icon: PieChart },
    ],
  },
  {
    title: "EXAMS & REPORTS",
    items: [
      { label: "Tests & Marks", to: "/marks", icon: FileText },
      { label: "Search & Checklist", to: "/search", icon: Search },
      { label: "Annual Visits", to: "/visits", icon: MapPin },
    ],
  },
  {
    title: "STAFF",
    items: [
      { label: "Staff & Teachers", to: "/staff", icon: Users },
      { label: "Salary", to: "/salary", icon: Wallet },
      { label: "Teacher Opinion", to: "/opinion", icon: MessageSquare },
    ],
  },
  {
    title: "CARDS & DATA",
    items: [
      { label: "QR ID Cards", to: "/id-cards", icon: CreditCard },
      { label: "Fee Slip", to: "/fees", icon: PieChart },
      { label: "Quick Add / Delete", to: "/record-manager", icon: Database },
      { label: "Settings & Backup", to: "/settings", icon: SettingsIcon },
    ],
  },
];

function HomePage() {
  const s = useStore();
  const date = todayISO();
  const list = students(s);
  const st = statsFor(s, date, list);
  const staffList = staff(s);
  const sst = statsFor(s, date, staffList);
  const day = s.attendance[date] || {};
  const recent = Object.entries(day)
    .map(([id, a]) => ({ id, ...a, member: s.members.find((m) => m.id === id) }))
    .filter((x) => x.member)
    .reverse()
    .slice(0, 6);

  return (
    <AppShell home>
      <div className="mt-3 rounded-2xl p-4 text-white" style={{ background: "linear-gradient(120deg, var(--c-brand), var(--c-brand2))" }}>
        <p className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--c-accent)" }}>
          {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}
        </p>
        <p className="mt-1 text-sm font-semibold text-white/90">
          {prettyDate(date)} • Students {list.length} • Staff {staffList.length}
        </p>
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <Mini label="Present" value={st.Present + st.Late} />
          <Mini label="Leave" value={st.Leave} />
          <Mini label="Absent" value={st.Absent} />
          <Mini label="Pending" value={st.Unmarked} />
        </div>
        <p className="mt-2 text-[11px] font-bold text-white/85">
          Student attendance {st.pct}% • Staff {sst.pct}%
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link to="/attendance" className="btn btn-accent">
          <QrCode size={18} /> QR Scan
        </Link>
        <Link to="/attendance-view" className="btn btn-soft">
          <ClipboardCheck size={18} /> Save Attendance
        </Link>
      </div>

      <Link to="/qr-search" className="btn btn-brand mt-2 w-full">
        <QrCode size={18} /> QR Search — Poori Detail & Print
      </Link>

      {SECTIONS.map((sec) => (
        <section key={sec.title}>
          <h2 className="section-title">{sec.title}</h2>
          <div className="space-y-2">
            {sec.items.map((it) => {
              const Icon = it.icon;
              return (
                <Link key={it.label} to={it.to} className="tile">
                  <span className="tile-icon">
                    <Icon size={22} />
                  </span>
                  <span className="flex-1 text-[15px] font-extrabold uppercase tracking-wide">{it.label}</span>
                  <TrendingUp size={16} className="opacity-40" />
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section>
        <h2 className="section-title">TODAY'S CHECK-INS</h2>
        <div className="card">
          {recent.length === 0 ? (
            <p className="py-4 text-center text-sm font-semibold text-ink/50">Abhi koi attendance nahi lagi. QR scan karein.</p>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--c-line)" }}>
              {recent.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--c-brand) 14%, transparent)", color: "var(--c-brand)" }}>
                    <Users size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{r.member.name}</p>
                    <p className="text-[11px] font-semibold text-ink/55">
                      {r.id} • {r.member.klass} • {r.via}
                    </p>
                  </div>
                  <span className="chip" style={{ background: "color-mix(in srgb, var(--c-ok) 15%, transparent)", color: "var(--c-ok)" }}>
                    {r.status} {r.time}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </AppShell>
  );
}

function Mini({ label, value }) {
  return (
    <div className="rounded-lg bg-white/15 py-1.5">
      <p className="text-[10px] font-bold uppercase text-white/80">{label}</p>
      <p className="text-base font-black">{value}</p>
    </div>
  );
}