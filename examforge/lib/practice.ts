"use client";
import { useEffect, useState } from "react";
import { idbAll, idbPut } from "./idb";
import type { Attempt } from "./exam";
export type PItem = { qid: string; type: string; topic: string; difficulty: string; moduleId: string; max: number; awarded: number; answered: boolean; text: string };
export type PSession = { id: string; startedAt: number; finishedAt: number; moduleId: string; items: PItem[] };
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
export function cleanPractice(raw: unknown): PSession[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 1000).flatMap(x => {
    const r = (x ?? {}) as Record<string, unknown>;
    if (typeof r.id !== "string" || !Array.isArray(r.items)) return [];
    const items = r.items.slice(0, 200).flatMap(y => { const i = (y ?? {}) as Record<string, unknown>; return typeof i.qid === "string" && num(i.max) > 0 ? [{ qid: i.qid, type: String(i.type ?? "").slice(0, 12), topic: String(i.topic ?? "").slice(0, 60), difficulty: String(i.difficulty ?? "").slice(0, 20), moduleId: String(i.moduleId ?? "").slice(0, 64), max: num(i.max), awarded: Math.min(num(i.max), Math.max(0, num(i.awarded))), answered: i.answered === true, text: String(i.text ?? "").slice(0, 300) }] : []; });
    return [{ id: r.id.slice(0, 64), startedAt: num(r.startedAt), finishedAt: num(r.finishedAt), moduleId: String(r.moduleId ?? "").slice(0, 64), items }];
  });
}
/** Latest outcome per question across practice and submitted exams. Skipped and pending items are ignored. */
export function missedIds(sessions: PSession[], attempts: Attempt[]): Set<string> {
  const ev: { t: number; id: string; missed: boolean }[] = [];
  for (const s of sessions) for (const i of s.items) if (i.answered) ev.push({ t: s.finishedAt, id: i.qid, missed: i.awarded < i.max });
  for (const a of attempts) if (a.status === "submitted") for (const q of a.questions) { const m = a.marks[q.id]; if (m && m.awarded !== null && (a.answers[q.id] ?? []).some(s => s.trim())) ev.push({ t: a.submittedAt ?? a.startedAt, id: q.id, missed: m.awarded < q.marks }); }
  const last = new Map<string, boolean>();
  for (const e of ev.sort((x, y) => x.t - y.t)) last.set(e.id, e.missed);
  return new Set([...last].filter(([, v]) => v).map(([k]) => k));
}
export function topicStats(sessions: PSession[], attempts: Attempt[]) {
  const out: Record<string, { aw: number; max: number }> = {};
  const add = (t: string, aw: number, max: number) => { const e = (out[t || "General"] ??= { aw: 0, max: 0 }); e.aw += aw; e.max += max; };
  for (const s of sessions) for (const i of s.items) if (i.answered) add(i.topic, i.awarded, i.max);
  for (const a of attempts) if (a.status === "submitted") for (const q of a.questions) { const m = a.marks[q.id]; if (m && m.awarded !== null && (a.answers[q.id] ?? []).some(s => s.trim())) add(q.topic, m.awarded, q.marks); }
  return out;
}
export const weakTopics = (st: Record<string, { aw: number; max: number }>, below = 0.7) => Object.entries(st).filter(([, v]) => v.max > 0 && v.aw / v.max < below).sort((a, b) => a[1].aw / a[1].max - b[1].aw / b[1].max).map(([k]) => k);

export function usePractice() {
  const [items, setItems] = useState<PSession[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { idbAll<unknown>("practice").then(x => setItems(cleanPractice(x).sort((a, b) => b.finishedAt - a.finishedAt))).catch(() => setError("Browser storage (IndexedDB) is unavailable. Practice results cannot be saved.")).finally(() => setReady(true)); }, []);
  const save = async (s: PSession) => { setItems(p => [s, ...p]); try { await idbPut(s, "practice"); } catch { setError("Could not save this practice session."); } };
  return { items, ready, error, save };
}
