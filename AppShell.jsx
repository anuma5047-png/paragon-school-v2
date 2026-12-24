import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Menu, ArrowLeft, Home, Users, QrCode, FileText, X, Database, Download, Upload,
  Palette, Fingerprint, Share2, HelpCircle, Settings as SettingsIcon, ChevronRight,
  Lock, ClipboardCheck, History, PieChart, Search, MapPin, Wallet, MessageSquare,
  CreditCard, GraduationCap, CalendarDays, Printer,
} from "lucide-react";
import { applyTheme, THEMES } from "@/lib/theme";
import { useStore, update, exportBackup, restoreBackup, todayISO, prettyDate } from "@/lib/store";
import LockScreen from "@/components/LockScreen";

export const MODULES = [
  { to: "/students", label: "Students", icon: Users },
  { to: "/classes", label: "Classes", icon: GraduationCap },
  { to: "/timetable", label: "Time Table", icon: CalendarDays },
  { to: "/attendance", label: "Mark Attendance (QR)", icon: QrCode },
  { to: "/attendance-view", label: "View / Update Attendance", icon: ClipboardCheck },
  { to: "/attendance-history", label: "Attendance History & Counts", icon: History },
  { to: "/marks", label: "Tests & Marks", icon: FileText },
  { to: "/search", label: "Search & Checklist", icon: Search },
  { to: "/visits", label: "Annual Visits", icon: MapPin },
  { to: "/staff", label: "Staff & Teachers", icon: Users },
  { to: "/salary", label: "Salary", icon: Wallet },
  { to: "/opinion", label: "Teacher Opinion", icon: MessageSquare },
  { to: "/id-cards", label: "QR ID Cards", icon: CreditCard },
  { to: "/fees", label: "Fee Slip", icon: PieChart },
  { to: "/record-manager", label: "Quick Add / Edit / Delete", icon: Database },
  { to: "/settings", label: "Settings & Backup", icon: SettingsIcon },
];

const TABS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/students", label: "Students", icon: Users },
  { to: "/attendance", label: "Scan", icon: QrCode },
  { to: "/search", label: "Reports", icon: FileText },
];

export default function AppShell({ children, title, subtitle, back = false, home = false, actions = null }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    applyTheme(s.school.theme);
  }, [s.school.theme]);

  useEffect(() => {
    try {
      setUnlocked(sessionStorage.getItem("pps_unlocked") === "1");
    } catch (e) {
      setUnlocked(true);
    }
  }, []);

  const unlock = () => {
    try {
      sessionStorage.setItem("pps_unlocked", "1");
    } catch (e) {
      /* ignore */
    }
    setUnlocked(true);
  };

  const onRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await restoreBackup(file);
      alert("Backup restore ho gaya.");
    } catch (err) {
      alert("Restore nahi hua: " + err.message);
    }
    e.target.value = "";
  };

  if (s.school.pin && !unlocked) {
    return <LockScreen school={s.school} onUnlock={unlock} />;
  }

  return (
    <div className="min-h-screen pb-28">
      <header
        className="sticky top-0 z-30 text-white no-print"
        style={{ background: "linear-gradient(135deg, var(--c-brand2), var(--c-brand))", paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-3 py-2.5">
          <button
            type="button"
            onClick={() => {
              if (!back) {
                setOpen(true);
                return;
              }
              if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
              else navigate({ to: "/" });
            }}
            aria-label={back ? "Back" : "Menu"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 active:scale-95"
          >
            {back ? <ArrowLeft size={22} /> : <Menu size={22} />}
          </button>

          {home ? (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-white p-1">
                {s.school.logo ? (
                  <img src={s.school.logo} alt="logo" className="h-full w-full object-contain" />
                ) : (
                  <GraduationCap size={26} color="var(--c-brand)" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-black uppercase leading-tight">{s.school.name}</p>
                <p className="truncate text-[13px] font-bold leading-tight">
                  {s.school.principal}. {s.school.phone}
                </p>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-black leading-tight">{title}</p>
              {subtitle ? <p className="truncate text-[11px] font-semibold text-white/75">{subtitle}</p> : null}
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1">{actions}</div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3 pb-4">{children}</main>

      {/* Drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 no-print">
          <div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col overflow-y-auto bg-surface shadow-2xl">
            <div
              className="p-4 text-white"
              style={{ background: "linear-gradient(135deg, var(--c-brand2), var(--c-brand))", paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
            >
              <div className="flex items-start justify-between">
                <div className="grid h-14 w-14 place-items-center overflow-hidden rounded-full bg-white p-1">
                  {s.school.logo ? (
                    <img src={s.school.logo} alt="logo" className="h-full w-full object-contain" />
                  ) : (
                    <GraduationCap size={28} color="var(--c-brand)" />
                  )}
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
                  <X size={18} />
                </button>
              </div>
              <p className="mt-2 text-xs font-bold text-white/85">
                {new Date().toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
              </p>
              <p className="mt-1 text-sm font-black uppercase leading-tight">{s.school.name}</p>
              <p className="text-[11px] font-semibold text-white/80">{s.school.location}</p>
            </div>

            <nav className="flex-1 py-2">
              <DrawerRow icon={Palette} label="Theme (20 designs)" onClick={() => { setThemesOpen(true); }} />
              <p className="px-4 pb-1 pt-3 text-[11px] font-black uppercase text-ink/45">Database</p>
              <DrawerRow icon={Download} label="Backup (download)" onClick={() => { exportBackup(); setOpen(false); }} />
              <label className="flex w-full items-center gap-3 px-4 py-3 text-sm font-bold text-ink active:bg-black/5">
                <Upload size={18} /> Restore backup
                <input type="file" accept="application/json,.json" className="hidden" onChange={onRestore} />
              </label>
              <DrawerRow icon={SettingsIcon} label="School settings" onClick={() => { navigate({ to: "/settings" }); setOpen(false); }} />
              <p className="px-4 pb-1 pt-3 text-[11px] font-black uppercase text-ink/45">Account</p>
              <DrawerRow icon={Lock} label="Change PIN" onClick={() => { navigate({ to: "/settings" }); setOpen(false); }} />
              <DrawerRow icon={Fingerprint} label="Biometric Login" onClick={() => { navigate({ to: "/settings" }); setOpen(false); }} />
              <p className="px-4 pb-1 pt-3 text-[11px] font-black uppercase text-ink/45">All Modules</p>
              {MODULES.map((m) => (
                <DrawerRow key={m.to} icon={m.icon} label={m.label} onClick={() => { navigate({ to: m.to }); setOpen(false); }} />
              ))}
              <p className="px-4 pb-1 pt-3 text-[11px] font-black uppercase text-ink/45">Others</p>
              <DrawerRow icon={Share2} label="Share app" onClick={() => { setOpen(false); window.navigator.share?.({ title: s.school.name, text: "Paragon School Software", url: window.location.origin }); }} />
              <DrawerRow icon={Printer} label="Print / Save PDF" onClick={() => { setOpen(false); window.print(); }} />
              <DrawerRow icon={HelpCircle} label="User Guide" onClick={() => { setOpen(false); alert("Har module list se khul jata hai. QR scan ke liye Scan tab dabayein, camera ki ijazat dein. Backup drawer se download hota hai."); }} />
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Theme sheet */}
      {themesOpen ? (
        <div className="fixed inset-0 z-50 flex items-end no-print">
          <div className="absolute inset-0 bg-black/45" onClick={() => setThemesOpen(false)} />
          <div className="relative max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-surface p-4 pb-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-base font-black">Theme select karein ({THEMES.length})</p>
              <button type="button" onClick={() => setThemesOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg bg-black/5">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { update((st) => ({ ...st, school: { ...st.school, theme: t.id } })); applyTheme(t.id); setThemesOpen(false); }}
                  className="flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold"
                  style={{ borderColor: s.school.theme === t.id ? "var(--c-brand)" : "var(--c-line)", borderWidth: s.school.theme === t.id ? 2 : 1 }}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-full"
                    style={{ background: `linear-gradient(135deg, hsl(${t.h} ${t.s}% 32%), hsl(${t.h} ${t.s}% 55%))` }}
                  />
                  <span className="truncate">{t.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bottom tabs */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface no-print"
        style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-3xl items-stretch">
          {TABS.map((t) => {
            const active = loc.pathname === t.to;
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold"
                style={{ color: active ? "var(--c-brand)" : "var(--c-muted)" }}
              >
                <Icon size={21} strokeWidth={active ? 2.6 : 2} />
                {t.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold"
            style={{ color: "var(--c-muted)" }}
          >
            <Menu size={21} />
            Menu
          </button>
        </div>
      </nav>
    </div>
  );
}

function DrawerRow({ icon: Icon, label, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-bold text-ink active:bg-black/5">
      <Icon size={18} />
      <span className="flex-1">{label}</span>
      <ChevronRight size={16} className="opacity-40" />
    </button>
  );
}