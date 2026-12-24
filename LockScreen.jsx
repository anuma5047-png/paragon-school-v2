import { useState } from "react";
import { Lock, Fingerprint, GraduationCap } from "lucide-react";
import { verifyPin, verifyBiometric } from "@/lib/security";

export default function LockScreen({ school, onUnlock }) {
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await verifyPin(value, school.pin);
    setBusy(false);
    if (ok) onUnlock();
    else {
      setErr("Ghalat PIN — dobara koshish karein");
      setValue("");
    }
  };

  const bio = async () => {
    setErr("");
    try {
      const ok = await verifyBiometric(school.biometric);
      if (ok) onUnlock();
      else setErr("Biometric confirm nahi hua");
    } catch (e) {
      setErr("Biometric fail: " + e.message);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-6" style={{ background: "linear-gradient(160deg, var(--c-brand2), var(--c-brand))" }}>
      <div className="w-full max-w-xs text-center text-white">
        <div className="mx-auto grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-white p-2">
          {school.logo ? <img src={school.logo} alt="logo" className="h-full w-full object-contain" /> : <GraduationCap size={40} color="var(--c-brand)" />}
        </div>
        <p className="mt-3 text-sm font-black uppercase leading-tight">{school.name}</p>
        <p className="text-[11px] font-semibold text-white/70">App lock — PIN daalein</p>

        <form onSubmit={submit} className="mt-4 space-y-2">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
            type="password"
            inputMode="numeric"
            placeholder="••••"
            className="h-14 w-full rounded-2xl bg-white/15 text-center text-2xl font-black tracking-[0.5em] text-white placeholder:text-white/40 focus:outline-none"
          />
          <button type="submit" disabled={busy} className="btn w-full bg-white text-black">
            <Lock size={17} /> Unlock
          </button>
        </form>

        {school.biometric ? (
          <button type="button" onClick={bio} className="btn mt-2 w-full bg-white/15 text-white">
            <Fingerprint size={18} /> Fingerprint / Face
          </button>
        ) : null}

        {err ? <p className="mt-2 text-xs font-bold text-amber-200">{err}</p> : null}
      </div>
    </div>
  );
}