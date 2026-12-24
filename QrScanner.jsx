import { useCallback, useEffect, useRef, useState } from "react";
import { X, Camera, RefreshCw, Keyboard, CheckCircle2, AlertTriangle, Copy, Loader2 } from "lucide-react";
import { beepOk, beepBad, beepDup } from "@/lib/beep";

export default function QrScanner({ open, onClose, onScan, title = "QR Scan" }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const detectorRef = useRef(null);
  const lastScan = useRef({ code: "", at: 0, name: "" });

  const [facing, setFacing] = useState("environment");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [last, setLast] = useState(null);
  const [manual, setManual] = useState("");

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRunning(false);
  }, []);

  const handleCode = useCallback(
    (raw) => {
      const code = String(raw || "").trim();
      if (!code) return;
      const now = Date.now();
      if (code === lastScan.current.code && now - lastScan.current.at < 4000) {
        beepDup();
        setLast({ status: "dup", name: lastScan.current.name || code, msg: "Ye QR abhi scan hua tha — attendance sirf ek baar lagti hai." });
        return;
      }
      lastScan.current = { code, at: now, name: "" };
      let res;
      try {
        res = onScan ? onScan(code) : { status: "ok", name: code };
      } catch (e) {
        res = { status: "bad", msg: e.message };
      }
      if (!res || res.status === "bad") {
        beepBad();
        setLast({ status: "bad", name: res?.name || code, msg: res?.msg || "Invalid QR — is ID ka record nahi mila." });
        return;
      }
      if (res.status === "dup") {
        beepDup();
        setLast({ status: "dup", name: res.name || code, msg: res.msg || "Attendance pehle hi lag chuki hai." });
        return;
      }
      beepOk();
      window.base44NativeBridge?.haptics?.notification?.("success");
      lastScan.current.name = res.name || code;
      setLast({ status: "ok", name: res.name || code, detail: res.detail || "", msg: res.msg || "" });
    },
    [onScan]
  );

  const loop = useCallback(async () => {
    const v = videoRef.current;
    const d = detectorRef.current;
    if (!v || !d) return;
    try {
      const codes = await d.detect(v);
      if (codes && codes.length) handleCode(codes[0].rawValue);
    } catch (e) {
      /* frame not ready */
    }
    timerRef.current = setTimeout(loop, 160);
  }, [handleCode]);

  const start = useCallback(
    async (face) => {
      setError("");
      setStarting(true);
      stop();
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("no-media");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => {});
        }
        setRunning(true);
        if (typeof window !== "undefined" && "BarcodeDetector" in window) {
          detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
          loop();
        } else {
          setError("Is device par camera QR reading support nahi hai. Neeche ID likh kar Enter dabayein.");
        }
      } catch (e) {
        if (e.name === "NotAllowedError" || e.name === "SecurityError") {
          setError("Camera permission band hai. Phone ki Settings > Apps > is app > Permissions > Camera > Allow karein, phir 'Dobara' dabayein.");
        } else if (e.name === "NotFoundError") {
          setError("Camera nahi mila. ID likh kar mark karein.");
        } else {
          setError("Camera start nahi hui. ID likh kar mark karein.");
        }
      } finally {
        setStarting(false);
      }
    },
    [loop, stop]
  );

  useEffect(() => {
    if (open) {
      lastScan.current = { code: "", at: 0, name: "" };
      setLast(null);
      setManual("");
      start(facing);
    } else {
      stop();
    }
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, facing]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black text-white">
      <div className="flex items-center gap-2 px-3 py-2" style={{ paddingTop: "calc(env(safe-area-inset-top) + 8px)" }}>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-xl bg-white/15">
          <X size={22} />
        </button>
        <p className="flex-1 text-sm font-black">{title}</p>
        <button
          type="button"
          onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
          className="flex h-11 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold"
        >
          <RefreshCw size={16} /> {facing === "environment" ? "Back" : "Front"}
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-56 w-56 rounded-3xl border-4 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
        </div>
        {starting ? (
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="animate-spin" size={30} />
          </div>
        ) : null}
        {!running && !starting ? (
          <div className="absolute inset-0 grid place-items-center px-6 text-center">
            <div>
              <Camera size={34} className="mx-auto" />
              <p className="mt-2 text-sm font-bold">{error || "Camera band hai"}</p>
              <button type="button" onClick={() => start(facing)} className="mt-3 rounded-xl bg-white px-4 py-2 text-sm font-black text-black">
                Camera shuru karein
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="bg-black/85 px-3 pb-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}>
        {last ? (
          <div
            className="mb-2 flex items-start gap-3 rounded-2xl px-3 py-3"
            style={{ background: last.status === "ok" ? "#0f7a46" : last.status === "dup" ? "#7a5a0f" : "#7a1b1b" }}
          >
            {last.status === "ok" ? <CheckCircle2 size={22} className="mt-0.5 shrink-0" /> : last.status === "dup" ? <Copy size={22} className="mt-0.5 shrink-0" /> : <AlertTriangle size={22} className="mt-0.5 shrink-0" />}
            <div className="min-w-0">
              <p className="text-lg font-black leading-tight">{last.name}</p>
              {last.detail ? <p className="text-xs font-semibold opacity-90">{last.detail}</p> : null}
              {last.msg ? <p className="mt-0.5 text-[11px] font-bold opacity-90">{last.msg}</p> : null}
            </div>
          </div>
        ) : (
          <p className="mb-2 text-center text-[11px] font-semibold text-white/70">QR card ko frame ke andar rakhein — scan khud ho jaye ga</p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCode(manual);
            setManual("");
          }}
          className="flex gap-2"
        >
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/12 px-3">
            <Keyboard size={18} className="shrink-0 opacity-70" />
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Ya ID likhein (2061 / T-101)"
              inputMode="text"
              className="h-11 w-full bg-transparent text-sm font-bold text-white placeholder:text-white/50 focus:outline-none"
            />
          </div>
          <button type="submit" className="rounded-xl bg-white px-4 text-sm font-black text-black">
            Mark
          </button>
        </form>
      </div>
    </div>
  );
}