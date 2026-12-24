import { useEffect, useState } from "react";

const KEY = "pps_school_v1";
export const STATUSES = ["Present", "Late", "Leave", "Absent"];

export const DEFAULT_CLASSES = [
  "Play Group", "Nursery", "Prep", "1st", "2nd", "3rd", "4th",
  "5th", "6th", "7th", "8th", "9th", "10th",
];

function demoMembers() {
  return [
    { id: "2061", role: "STUDENT", name: "Zoya Fatima", father: "Majeed Tariq", klass: "Play Group", phones: "0300-7001061", dob: "2019-04-12", salary: 0 },
    { id: "2071", role: "STUDENT", name: "Bilal Ahmed", father: "Ahmed Raza", klass: "1st", phones: "0301-7002071", dob: "2017-09-03", salary: 0 },
    { id: "2072", role: "STUDENT", name: "Hira Noor", father: "Noor Khan", klass: "5th", phones: "0302-7002072", dob: "2014-02-21", salary: 0 },
    { id: "2073", role: "STUDENT", name: "Usman Ali", father: "Ali Akbar", klass: "10th", phones: "0303-7002073", dob: "2009-11-08", salary: 0 },
    { id: "T-101", role: "TEACHER", name: "Sana Rafiq", father: "Rafiq Ahmed", klass: "Mathematics", subject: "Mathematics", designation: "Senior Teacher", phones: "0304-7001101", salary: 45000 },
    { id: "T-102", role: "TEACHER", name: "Adnan Sheikh", father: "Sheikh Imran", klass: "English", subject: "English", designation: "Teacher", phones: "0305-7001102", salary: 40000 },
    { id: "T-103", role: "STAFF", name: "Nazia Liaquat", father: "Liaquat Abbas", klass: "Office", subject: "Office", designation: "Staff", phones: "0306-7001103", salary: 25000 },
  ];
}

export function seedState() {
  return {
    school: {
      name: "PARAGON PUBLIC HIGH SCHOOL",
      urdu: "پیراگون پبلک سکول ملتان",
      principal: "FAKHAR MAJEED",
      phone: "03007365180",
      location: "Multan, Punjab, Pakistan",
      logo: "",
      watermark: true,
      startTime: "08:00",
      grace: 10,
      theme: "indigo",
      pin: "",
      biometric: null,
      lastBackup: "",
      passPct: 60,
      normalPct: 40,
    },
    classes: DEFAULT_CLASSES.map((name, i) => ({ id: "c" + (i + 1), name })),
    members: demoMembers(),
    attendance: {},
    marks: [],
    visits: [],
    visitMarks: {},
    opinions: [],
    annualRemarks: {},
    fees: [],
    timetable: {},
    tests: ["Monthly Test", "Class Test", "QAT Practice Test"],
  };
}

let state = null;
const subs = new Set();
const SEED = seedState();

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    return { ...seedState(), ...parsed, school: { ...seedState().school, ...(parsed.school || {}) } };
  } catch {
    return seedState();
  }
}

export function getState() {
  if (!state) {
    if (typeof window === "undefined") return SEED;
    state = read();
  }
  return state;
}

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

function emit() {
  subs.forEach((fn) => fn());
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn("save failed", e);
  }
}

export function setState(patch) {
  if (!state) getState();
  state = typeof patch === "function" ? patch(state) : { ...state, ...patch };
  persist();
  emit();
  return state;
}

export function update(fn) {
  if (!state) getState();
  const next = fn(state);
  state = next || state;
  persist();
  emit();
  return state;
}

export function useStore() {
  const [, force] = useState(0);
  useEffect(() => {
    if (!state) state = read();
    force((n) => n + 1);
    return subscribe(() => force((n) => n + 1));
  }, []);
  return state || SEED;
}

/* ---------- helpers ---------- */

export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function prettyDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function nowTime() {
  return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function memberById(s, id) {
  return s.members.find((m) => String(m.id).toLowerCase() === String(id).trim().toLowerCase());
}

export function students(s) {
  return s.members.filter((m) => m.role === "STUDENT");
}

export function staff(s) {
  return s.members.filter((m) => m.role !== "STUDENT");
}

export function setAttendance(date, memberId, status, via) {
  update((s) => {
    const day = { ...(s.attendance[date] || {}) };
    day[memberId] = { status, time: nowTime(), via: via || "Manual" };
    return { ...s, attendance: { ...s.attendance, [date]: day } };
  });
}

export function clearAttendance(date, memberId) {
  update((s) => {
    const day = { ...(s.attendance[date] || {}) };
    delete day[memberId];
    return { ...s, attendance: { ...s.attendance, [date]: day } };
  });
}

export function statsFor(s, date, list) {
  const day = s.attendance[date] || {};
  const r = { Present: 0, Late: 0, Leave: 0, Absent: 0, Unmarked: 0, total: list.length };
  list.forEach((m) => {
    const a = day[m.id];
    if (!a || !a.status) r.Unmarked += 1;
    else r[a.status] = (r[a.status] || 0) + 1;
  });
  r.marked = r.total - r.Unmarked;
  r.pct = r.total ? Math.round(((r.Present + r.Late) / r.total) * 100) : 0;
  return r;
}

export function memberRange(s, id, from, to) {
  let present = 0, late = 0, leave = 0, absent = 0;
  Object.keys(s.attendance).forEach((d) => {
    if (from && d < from) return;
    if (to && d > to) return;
    const a = s.attendance[d]?.[id];
    if (!a) return;
    if (a.status === "Present") present += 1;
    else if (a.status === "Late") late += 1;
    else if (a.status === "Leave") leave += 1;
    else if (a.status === "Absent") absent += 1;
  });
  const marked = present + late + leave + absent;
  return { present, late, leave, absent, marked, pct: marked ? Math.round(((present + late) / marked) * 100) : 0 };
}

export function salaryFor(s, m, month) {
  let present = 0, late = 0, leave = 0, absent = 0;
  Object.keys(s.attendance).forEach((d) => {
    if (month && !d.startsWith(month)) return;
    const a = s.attendance[d]?.[m.id];
    if (!a) return;
    if (a.status === "Present") present += 1;
    else if (a.status === "Late") late += 1;
    else if (a.status === "Leave") leave += 1;
    else if (a.status === "Absent") absent += 1;
  });
  const worked = present + late;
  const lateCuts = Math.floor(late / 3);
  const paidDays = Math.max(0, worked - lateCuts);
  const perDay = (Number(m.salary) || 0) / 26;
  return { present, late, leave, absent, worked, lateCuts, paidDays, perDay, payable: Math.round(perDay * paidDays) };
}

export function monthKey(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 7);
}

export function addClass(name) {
  const clean = String(name || "").trim();
  if (!clean) return { ok: false, msg: "Class ka naam likhein" };
  const s = getState();
  if (s.classes.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, msg: "Ye class pehle se mojood hai" };
  }
  update((st) => ({ ...st, classes: [...st.classes, { id: "c" + Date.now(), name: clean }] }));
  return { ok: true };
}

export function deleteClass(id) {
  update((s) => ({ ...s, classes: s.classes.filter((c) => c.id !== id) }));
}

export function upsertMember(member) {
  update((s) => {
    const exists = s.members.some((m) => String(m.id).toLowerCase() === String(member.id).toLowerCase());
    const members = exists
      ? s.members.map((m) => (String(m.id).toLowerCase() === String(member.id).toLowerCase() ? { ...m, ...member } : m))
      : [...s.members, member];
    return { ...s, members };
  });
}

export function deleteMember(id) {
  update((s) => ({ ...s, members: s.members.filter((m) => m.id !== id) }));
}

/* ---------- files ---------- */

export function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function exportBackup() {
  const s = getState();
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  downloadFile(`paragon-backup-${stamp}.json`, JSON.stringify(s, null, 2), "application/json");
  update((st) => ({ ...st, school: { ...st.school, lastBackup: new Date().toISOString() } }));
  return `paragon-backup-${stamp}.json`;
}

export async function restoreBackup(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || !parsed.members) throw new Error("Ye sahi backup file nahi hai");
  setState({ ...seedState(), ...parsed, school: { ...seedState().school, ...(parsed.school || {}) } });
  return true;
}

export function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportMembersCSV(list, filename = "students.csv") {
  const head = ["AdmissionID", "Name", "FatherName", "Class", "Role", "Phone", "DOB", "Salary", "BForm", "FatherCNIC", "MotherCNIC", "Address"];
  const rows = list.map((m) => [m.id, m.name, m.father, m.klass, m.role, m.phones, m.dob, m.salary, m.bform, m.fatherCnic, m.motherCnic, m.address]);
  const csv = [head, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
  downloadFile(filename, csv, "text/csv;charset=utf-8");
  return filename;
}

export function exportCSV(headers, rows, filename) {
  const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
  downloadFile(filename, csv, "text/csv;charset=utf-8");
  return filename;
}

function splitLine(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (q && line[i + 1] === '"') { cur += '"'; i += 1; } else q = !q;
    } else if (ch === "," && !q) {
      out.push(cur); cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

export function importMembersCSV(text) {
  const lines = String(text).split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return 0;
  const start = /admission|name/i.test(lines[0]) ? 1 : 0;
  let count = 0;
  for (let i = start; i < lines.length; i += 1) {
    const c = splitLine(lines[i]);
    if (!c[0]) continue;
    upsertMember({
      id: c[0],
      name: c[1] || "",
      father: c[2] || "",
      klass: c[3] || "",
      role: "STUDENT",
      phones: c[5] || c[7] || "",
      bform: c[4] || "",
      fatherCnic: c[5] || "",
      motherCnic: c[6] || "",
      address: c[7] || "",
    });
    count += 1;
  }
  return count;
}

export function classNames(s) {
  return s.classes.map((c) => c.name);
}

export function ageOf(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

export function gradeOf(pct, s) {
  const pass = Number(s?.school?.passPct ?? 60);
  const normal = Number(s?.school?.normalPct ?? 40);
  if (pct >= 80) return "A+";
  if (pct >= 70) return "A";
  if (pct >= pass) return "B";
  if (pct >= normal) return "C";
  return "F";
}

export function resultOf(pct, s) {
  const pass = Number(s?.school?.passPct ?? 60);
  const normal = Number(s?.school?.normalPct ?? 40);
  if (pct >= pass) return "Pass";
  if (pct >= normal) return "Normal";
  return "Fail";
}