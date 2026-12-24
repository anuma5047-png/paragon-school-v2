import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Upload, Save, Trash2, Lock, Fingerprint, Palette, RefreshCw } from "lucide-react";
import AppShell from "@/components/AppShell";
import { THEMES, applyTheme } from "@/lib/theme";
import {
  useStore, update, exportBackup, restoreBackup, exportMembersCSV, importMembersCSV,
  seedState, setState, downloadFile, students, staff,
} from "@/lib/store";
import { hashPin, verifyPin, enrollBiometric } from "@/lib/security";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings & Backup — Paragon Public High School" }] }),
  component: SettingsPage,
});

function shrink(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 300 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function SettingsPage() {
  const s = useStore();
  const [f, setF] = useState({ ...s.school });
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [msg, setMsg] = useState("");
  const [csv, setCsv] = useState("");

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    setF({ ...s.school });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.school]);

  const saveSchool = (e) => {
    e.preventDefault();
    update((st) => ({ ...st, school: { ...st.school, ...f } }));
    setMsg("Settings save ho gayi");
  };

  const onLogo = async (file) => {
    if (!file) return;
    const data = await shrink(file);
    set("logo", data);
    update((st) => ({ ...st, school: { ...st.school, logo: data } }));
  };

  const savePin = async () => {
    if (!/^\d{4,6}$/.test(pin)) {
      setMsg("PIN 4 se 6 digits ka hona chahiye");
      return;
    }
    if (pin !== pin2) {
      setMsg("Dono PIN same nahi hain");
      return;
    }
    const hash = await hashPin(pin);
    update((st) => ({ ...st, school: { ...st.school, pin: hash } }));
    setPin("");
    setPin2("");
    setMsg("PIN set ho gaya. App khulte waqt PIN mangega.");
  };

  const removePin = () => {
    if (!confirm("App lock hata dein?")) return;
    update((st) => ({ ...st, school: { ...st.school, pin: "" } }));
    sessionStorage.removeItem("pps_unlocked");
    setMsg("App lock hata diya gaya");
  };

  const testBiometric = async () => {
    try {
      const id = await enrollBiometric();
      update((st) => ({ ...st, school: { ...st.school, biometric: id } }));
      setMsg("Biometric set ho gaya. Lock screen par fingerprint button aayega.");
    } catch (e) {
      setMsg("Biometric set nahi hua: " + e.message);
    }
  };

  const clearBiometric = () => {
    update((st) => ({ ...st, school: { ...st.school, biometric: null } }));
    setMsg("Biometric hata diya");
  };

  const onRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await restoreBackup(file);
      setMsg("Backup restore ho gaya");
    } catch (err) {
      setMsg("Restore nahi hua: " + err.message);
    }
    e.target.value = "";
  };

  const deleteAll = () => {
    if (!confirm("Sab data delete karein? Ye wapas nahi aayega. Pehle backup lein.")) return;
    if (!confirm("Aakhri tasdeeq: sab students, staff, attendance, marks delete honge.")) return;
    const fresh = seedState();
    fresh.members = [];
    fresh.school = { ...s.school };
    setState(fresh);
    setMsg("Sab data delete ho gaya");
  };

  return (
    <AppShell title="Settings & Backup" subtitle="School profile, theme, data, lock" back>
      {msg ? <p className="mt-3 rounded-xl px-3 py-2 text-xs font-bold" style={{ background: "color-mix(in srgb, var(--c-ok) 14%, transparent)", color: "var(--c-ok)" }}>{msg}</p> : null}

      <form onSubmit={saveSchool} className="mt-3 card space-y-2">
        <p className="text-sm font-black">School profile</p>
        <div className="flex items-center gap-2">
          <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-xl" style={{ background: "var(--c-bg)" }}>
            {f.logo ? <img src={f.logo} alt="logo" className="h-full w-full object-contain" /> : null}
          </div>
          <label className="btn btn-soft">
            Logo upload
            <input type="file" accept="image/*" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
          </label>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" checked={!!f.watermark} onChange={(e) => set("watermark", e.target.checked)} />
            Watermark
          </label>
        </div>
        <input className="field" value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder="School name (English)" />
        <input className="field urdu" value={f.urdu || ""} onChange={(e) => set("urdu", e.target.value)} placeholder="School name (Urdu)" />
        <div className="grid grid-cols-2 gap-2">
          <input className="field" value={f.principal || ""} onChange={(e) => set("principal", e.target.value)} placeholder="Principal" />
          <input className="field" value={f.phone || ""} onChange={(e) => set("phone", e.target.value)} placeholder="Phone" />
        </div>
        <input className="field" value={f.location || ""} onChange={(e) => set("location", e.target.value)} placeholder="Location" />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">School start time</label>
            <input type="time" className="field" value={f.startTime || "08:00"} onChange={(e) => set("startTime", e.target.value)} />
          </div>
          <div>
            <label className="label">Grace minutes</label>
            <input type="number" className="field" value={f.grace ?? 10} onChange={(e) => set("grace", e.target.value)} />
          </div>
          <div>
            <label className="label">Pass ≥ %</label>
            <input type="number" className="field" value={f.passPct ?? 60} onChange={(e) => set("passPct", e.target.value)} />
          </div>
          <div>
            <label className="label">Normal ≥ %</label>
            <input type="number" className="field" value={f.normalPct ?? 40} onChange={(e) => set("normalPct", e.target.value)} />
          </div>
        </div>
        <button type="submit" className="btn btn-brand w-full">
          <Save size={17} /> Save settings
        </button>
      </form>

      <div className="mt-3 card">
        <p className="flex items-center gap-2 text-sm font-black"><Palette size={17} /> Theme ({THEMES.length})</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { update((st) => ({ ...st, school: { ...st.school, theme: t.id } })); applyTheme(t.id); set("theme", t.id); }}
              className="rounded-xl border p-1.5 text-[10px] font-bold"
              style={{ borderColor: s.school.theme === t.id ? "var(--c-brand)" : "var(--c-line)", borderWidth: s.school.theme === t.id ? 2 : 1 }}
            >
              <span className="mb-1 block h-7 w-full rounded-md" style={{ background: `linear-gradient(135deg, hsl(${t.h} ${t.s}% 32%), hsl(${t.h} ${t.s}% 58%))` }} />
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 card space-y-2">
        <p className="flex items-center gap-2 text-sm font-black"><Download size={17} /> Backup & data</p>
        <button type="button" onClick={() => { const n = exportBackup(); setMsg("Backup download ho gaya: " + n); }} className="btn btn-brand w-full">
          <Download size={17} /> Backup download (JSON)
        </button>
        <label className="btn btn-soft w-full">
          <Upload size={17} /> Restore backup
          <input type="file" accept="application/json,.json" className="hidden" onChange={onRestore} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { exportMembersCSV(students(s), "students.csv"); setMsg("students.csv download ho gaya"); }} className="btn btn-soft">
            Students CSV
          </button>
          <button type="button" onClick={() => { exportMembersCSV(staff(s), "staff.csv"); setMsg("staff.csv download ho gaya"); }} className="btn btn-soft">
            Staff CSV
          </button>
        </div>
        <label className="btn btn-soft w-full">
          <Upload size={17} /> CSV import (students)
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const n = importMembersCSV(await file.text());
              setMsg(n + " students import ho gaye");
              e.target.value = "";
            }}
          />
        </label>
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={3} placeholder="Ya CSV paste karein: ID,Name,Father,Class" className="field font-mono text-xs" />
        <button type="button" onClick={() => { const n = importMembersCSV(csv); setMsg(n + " students import ho gaye"); setCsv(""); }} className="btn btn-soft w-full">
          Paste se import karein
        </button>
        <button
          type="button"
          onClick={() => { const head = "AdmissionID,Name,FatherName,Class\n2061,Zoya Fatima,Majeed Tariq,Play Group\n"; downloadFile("students-sample.csv", head, "text/csv"); }}
          className="btn btn-soft w-full"
        >
          Sample CSV download
        </button>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={() => { if (confirm("Demo data wapas load karein? Mojooda data replace hoga.")) setState(seedState()); }} className="btn btn-soft">
            <RefreshCw size={16} /> Reset demo
          </button>
          <button type="button" onClick={deleteAll} className="btn btn-danger">
            <Trash2 size={16} /> Delete all
          </button>
        </div>
      </div>

      <div className="mt-3 card space-y-2">
        <p className="flex items-center gap-2 text-sm font-black"><Lock size={17} /> Change PIN / App lock</p>
        <p className="text-[11px] font-semibold text-ink/55">
          {s.school.pin ? "PIN set hai — app khulte waqt PIN mangega." : "PIN set nahi hai. App baghair PIN khulti hai."}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input className="field" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Naya PIN (4-6)" inputMode="numeric" type="password" />
          <input className="field" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Dobara PIN" inputMode="numeric" type="password" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={savePin} className="btn btn-brand">
            <Lock size={16} /> Save PIN
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!s.school.pin) { setMsg("Pehle PIN set karein"); return; }
              const ok = await verifyPin(pin || "0000", s.school.pin);
              setMsg(ok ? "PIN sahi hai" : "PIN galat hai (naya PIN field mein likh kar test karein)");
            }}
            className="btn btn-soft"
          >
            Test PIN
          </button>
        </div>
        {s.school.pin ? (
          <button type="button" onClick={removePin} className="btn btn-danger w-full">
            <Trash2 size={16} /> App lock hataein
          </button>
        ) : null}
      </div>

      <div className="mt-3 card space-y-2">
        <p className="flex items-center gap-2 text-sm font-black"><Fingerprint size={17} /> Biometric login</p>
        <p className="text-[11px] font-semibold text-ink/55">
          {s.school.biometric ? "Biometric set hai — lock screen par fingerprint button milega." : "Phone ka fingerprint / face unlock set karein."}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={testBiometric} className="btn btn-brand">
            <Fingerprint size={16} /> Set biometric
          </button>
          <button type="button" onClick={clearBiometric} className="btn btn-soft">
            Hataein
          </button>
        </div>
      </div>

      <Link to="/classes" className="btn btn-soft mt-3 w-full">
        Classes manage karein
      </Link>
    </AppShell>
  );
}