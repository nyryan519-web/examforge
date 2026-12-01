"use client";
import { cleanQuestion, type Question } from "./questions";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Mod = { id: string; code: string; name: string; description: string; color: string; examDate: string; progress: number };
export type Exam = { id: string; moduleId: string; date: string; score: number; questions: number; title: string };
export type AppData = { version: 2; modules: Mod[]; exams: Exam[]; questions: Question[]; settings: { displayName: string } };

export const KEY = "examforge:data:v1";
export const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#8b5cf6", "#64748b"];
export const emptyData = (): AppData => ({ version: 2, modules: [], exams: [], questions: [], settings: { displayName: "" } });

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string) => ({ ok: false as const, error });

export function validate(raw: unknown): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return fail("This is not a valid ExamForge backup.");
  const r = raw as Record<string, unknown>;
  if (r.version !== undefined && r.version !== 1 && r.version !== 2) return fail("Unsupported backup version.");
  if (!Array.isArray(r.modules) || r.modules.length > 200) return fail("Modules are missing or there are more than 200.");
  const exams0 = r.exams === undefined ? [] : r.exams;
  if (!Array.isArray(exams0) || exams0.length > 5000) return fail("Exams are invalid or there are more than 5000.");
  const ids = new Set<string>();
  const modules: Mod[] = [];
  for (let i = 0; i < r.modules.length; i++) {
    const m = (r.modules[i] ?? {}) as Record<string, unknown>;
    const code = text(m.code, 12), name = text(m.name, 80);
    if (typeof m.id !== "string" || !m.id || ids.has(m.id)) return fail(`Module ${i + 1} has a missing or duplicate id.`);
    if (!code || !name) return fail(`Module ${i + 1} needs a code and a name.`);
    const examDate = m.examDate == null ? "" : m.examDate;
    if (examDate !== "" && !(typeof examDate === "string" && DATE.test(examDate))) return fail(`Module ${i + 1} has an invalid exam date.`);
    ids.add(m.id);
    modules.push({
      id: m.id, code, name, description: text(m.description, 500), examDate: examDate as string,
      color: typeof m.color === "string" && /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : COLORS[0],
      progress: typeof m.progress === "number" && isFinite(m.progress) ? Math.min(100, Math.max(0, Math.round(m.progress))) : 0,
    });
  }
  const exams: Exam[] = [];
  for (let i = 0; i < exams0.length; i++) {
    const e = (exams0[i] ?? {}) as Record<string, unknown>;
    if (typeof e.id !== "string" || !e.id) return fail(`Exam ${i + 1} has no id.`);
    if (typeof e.moduleId !== "string" || !ids.has(e.moduleId)) return fail(`Exam ${i + 1} refers to an unknown module.`);
    if (typeof e.date !== "string" || !DATE.test(e.date)) return fail(`Exam ${i + 1} has an invalid date.`);
    if (typeof e.score !== "number" || !(e.score >= 0 && e.score <= 100)) return fail(`Exam ${i + 1} has a score outside 0 to 100.`);
    const q = typeof e.questions === "number" && e.questions >= 0 && e.questions <= 1000 ? Math.round(e.questions) : 0;
    exams.push({ id: e.id, moduleId: e.moduleId, date: e.date, score: e.score, questions: q, title: text(e.title, 80) || "Practice exam" });
  }
  const q0 = r.questions === undefined ? [] : r.questions;
  if (!Array.isArray(q0) || q0.length > 5000) return fail("Questions are invalid or there are more than 5000.");
  const questions: Question[] = [];
  for (let i = 0; i < q0.length; i++) {
    const q = cleanQuestion(q0[i]);
    if (typeof q === "string") return fail(`Question ${i + 1}: ${q}`);
    if (!ids.has(q.moduleId)) q.moduleId = "";
    questions.push(q);
  }
  const s = (r.settings ?? {}) as Record<string, unknown>;
  return { ok: true, data: { version: 2, modules, exams, questions, settings: { displayName: text(s.displayName, 40) } } };
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    const v = validate(JSON.parse(raw));
    return v.ok ? v.data : emptyData();
  } catch { return emptyData(); }
}

export function sampleData(): AppData {
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); };
  const id = () => crypto.randomUUID();
  const modules: Mod[] = [
    { id: id(), code: "BIO101", name: "Cell Biology", description: "Sample data", color: COLORS[2], examDate: day(12), progress: 55 },
    { id: id(), code: "ECO201", name: "Microeconomics", description: "Sample data", color: COLORS[1], examDate: day(25), progress: 30 },
    { id: id(), code: "CS150", name: "Data Structures", description: "Sample data", color: COLORS[0], examDate: day(40), progress: 70 },
  ];
  const ex = (m: number, ago: number, score: number, questions: number, n: number): Exam =>
    ({ id: id(), moduleId: modules[m].id, date: day(-ago), score, questions, title: `Sample mock ${n}` });
  return { version: 2, modules, questions: [], settings: { displayName: "" },
    exams: [ex(0, 35, 52, 20, 1), ex(1, 28, 61, 25, 2), ex(2, 21, 74, 20, 3), ex(0, 14, 63, 30, 4), ex(1, 7, 58, 25, 5), ex(2, 3, 81, 30, 6), ex(0, 1, 70, 30, 7)] };
}

type Store = { ready: boolean; data: AppData; saveFailed: boolean; update: (fn: (d: AppData) => AppData) => void; replace: (d: AppData) => void; reset: () => void };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setData(load()); setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) setData(load()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(data)); setSaveFailed(false); } catch { setSaveFailed(true); }
  }, [data, ready]);

  const value: Store = { ready, data, saveFailed, update: setData, replace: setData, reset: () => setData(emptyData()) };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
