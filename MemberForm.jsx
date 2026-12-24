import { useEffect, useState } from "react";
import { X, Trash2, Camera } from "lucide-react";
import { useStore, upsertMember, deleteMember } from "@/lib/store";

function shrink(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 420;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function MemberForm({ open, onClose, member, mode = "STUDENT" }) {
  const s = useStore();
  const [f, setF] = useState({});
  const isStudent = mode === "STUDENT";
  const isEdit = !!(member && member.id);

  useEffect(() => {
    if (!open) return;
    setF(
      member && member.id
        ? { ...member }
        : { role: isStudent ? "STUDENT" : "TEACHER", klass: isStudent ? s.classes[0]?.name || "" : "", salary: 0 }
    );
  }, [open, member, isStudent, s.classes]);

  if (!open) return null;
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const save = (e) => {
    e.preventDefault();
    if (!String(f.id || "").trim() || !String(f.name || "").trim()) {
      alert("ID aur naam zaroori hai");
      return;
    }
    upsertMember({ ...f, id: String(f.id).trim(), salary: Number(f.salary) || 0 });
    onClose();
  };

  const onPhoto = async (file) => {
    if (!file) return;
    set("photo", await shrink(file));
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-end sm:items-center sm:justify-center">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <form
        onSubmit={save}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-surface p-4 sm:max-w-lg sm:rounded-3xl"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-base font-black">{isEdit ? "Record update karein" : isStudent ? "Naya student" : "Naya teacher / staff"}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-lg bg-black/5">
            <X size={18} />
          </button>
        </div>

        <div className="mb-3 flex items-center gap-3">
          <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-2xl" style={{ background: "var(--c-bg)" }}>
            {f.photo ? <img src={f.photo} alt="photo" className="h-full w-full object-cover" /> : <Camera size={22} className="opacity-40" />}
          </div>
          <label className="btn btn-soft">
            Photo lein
            <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          {f.photo ? (
            <button type="button" onClick={() => set("photo", "")} className="text-xs font-bold text-bad">
              Hatayein
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">ID / Admission No *</label>
            <input className="field" value={f.id || ""} onChange={(e) => set("id", e.target.value)} placeholder="2061" required />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="field" value={f.role || "STUDENT"} onChange={(e) => set("role", e.target.value)}>
              <option value="STUDENT">Student</option>
              <option value="TEACHER">Teacher</option>
              <option value="STAFF">Staff</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Naam *</label>
            <input className="field" value={f.name || ""} onChange={(e) => set("name", e.target.value)} required />
          </div>
          <div className="col-span-2">
            <label className="label">Walid ka naam</label>
            <input className="field" value={f.father || ""} onChange={(e) => set("father", e.target.value)} />
          </div>
          <div>
            <label className="label">Class / Dept</label>
            {isStudent ? (
              <select className="field" value={f.klass || ""} onChange={(e) => set("klass", e.target.value)}>
                {s.classes.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            ) : (
              <input className="field" value={f.klass || ""} onChange={(e) => set("klass", e.target.value)} placeholder="Mathematics / Office" />
            )}
          </div>
          <div>
            <label className="label">Mobile</label>
            <input className="field" value={f.phones || ""} onChange={(e) => set("phones", e.target.value)} placeholder="0300-1234567" />
          </div>
          <div>
            <label className="label">Date of birth</label>
            <input type="date" className="field" value={f.dob || ""} onChange={(e) => set("dob", e.target.value)} />
          </div>
          <div>
            <label className="label">{isStudent ? "B-Form" : "CNIC"}</label>
            <input className="field" value={(isStudent ? f.bform : f.cnic) || ""} onChange={(e) => set(isStudent ? "bform" : "cnic", e.target.value)} />
          </div>
          {isStudent ? (
            <>
              <div>
                <label className="label">Father CNIC</label>
                <input className="field" value={f.fatherCnic || ""} onChange={(e) => set("fatherCnic", e.target.value)} />
              </div>
              <div>
                <label className="label">Mother CNIC</label>
                <input className="field" value={f.motherCnic || ""} onChange={(e) => set("motherCnic", e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="label">Designation</label>
                <input className="field" value={f.designation || ""} onChange={(e) => set("designation", e.target.value)} />
              </div>
              <div>
                <label className="label">Monthly salary (PKR)</label>
                <input type="number" className="field" value={f.salary ?? 0} onChange={(e) => set("salary", e.target.value)} />
              </div>
            </>
          )}
          <div className="col-span-2">
            <label className="label">Address / notes</label>
            <input className="field" value={f.address || ""} onChange={(e) => set("address", e.target.value)} />
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button type="submit" className="btn btn-brand flex-1">
            Save
          </button>
          {isEdit ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`${f.name} ka record delete karein?`)) {
                  deleteMember(f.id);
                  onClose();
                }
              }}
              className="btn btn-danger"
            >
              <Trash2 size={17} />
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}