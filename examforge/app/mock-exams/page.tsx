"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useAttempts } from "@/lib/attempts";
import { QTYPES, DIFFS, isWritten, type QType } from "@/lib/questions";
import { makeAttempt, submitAttempt, remainingMs, shuffle, type Attempt } from "@/lib/exam";
import Results from "@/components/exam-results";

const Body = ({ text }: { text: string }) => <div className="space-y-2">{text.split("```").map((p, i) => i % 2 ? <pre key={i} className="overflow-auto rounded-md bg-line/50 p-3 text-xs">{p.replace(/^\w*\n/, "")}</pre> : <p key={i} className="whitespace-pre-wrap">{p}</p>)}</div>;

function Player({ a, save }: { a: Attempt; save: (a: Attempt) => Promise<void> }) {
  const [now, setNow] = useState(Date.now());
  const done = useRef(false);
  const q = a.questions[a.cur], ans = a.answers[q.id] ?? [];
  const submit = async () => { if (done.current || a.status === "submitted") return; done.current = true; await save(submitAttempt(a, Date.now())); };
  const left = remainingMs(a, now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (left === 0) submit(); });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches("textarea,input[type=text]")) return; if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const go = (d: number) => save({ ...a, cur: Math.min(a.questions.length - 1, Math.max(0, a.cur + d)) });
  const set = (v: string[]) => save({ ...a, answers: { ...a.answers, [q.id]: v } });
  const answered = a.questions.filter(x => (a.answers[x.id] ?? []).some(s => s.trim())).length;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0"), ss = String(Math.floor(left / 1000) % 60).padStart(2, "0");
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{a.title}</p><p className="text-xs text-muted">{answered} of {a.questions.length} answered</p></div>
        <p role="timer" className={`font-mono text-xl ${left < 60000 ? "text-red-500" : ""}`}>{mm}:{ss}</p>
        <button className="btn" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>Fullscreen</button>
        <button className="btn btn-primary" onClick={() => confirm(`${a.questions.length - answered} unanswered question(s). Submit now?`) && submit()}>Submit</button></div>
      <div className="h-1.5 rounded bg-line"><div className="h-1.5 rounded bg-accent" style={{ width: `${answered / a.questions.length * 100}%` }} /></div>
      <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
        <div className="card space-y-4">
          <p className="text-xs text-muted">Question {a.cur + 1} of {a.questions.length} · {QTYPES[q.type]} · {q.marks} mark{q.marks > 1 ? "s" : ""}</p>
          <Body text={q.text} />
          {(q.type === "mcq" || q.type === "tf") && <div className="space-y-2">{(q.type === "tf" ? ["true", "false"] : q.options).map(o => <label key={o} className="flex items-center gap-2 text-sm"><input type="radio" name={q.id} checked={ans[0] === o} onChange={() => set([o])} />{q.type === "tf" ? o[0].toUpperCase() + o.slice(1) : o}</label>)}</div>}
          {q.type === "mrq" && <div className="space-y-2">{q.options.map(o => <label key={o} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ans.includes(o)} onChange={() => set(ans.includes(o) ? ans.filter(x => x !== o) : [...ans, o])} />{o}</label>)}</div>}
          {q.type === "fill" && <input type="text" className="input" aria-label="Answer" value={ans[0] ?? ""} onChange={e => set([e.target.value])} />}
          {isWritten(q.type) && <textarea className="input" rows={6} aria-label="Answer" value={ans[0] ?? ""} onChange={e => set([e.target.value])} />}
          <div className="flex flex-wrap gap-2"><button className="btn" disabled={!a.cur} onClick={() => go(-1)}>Previous</button><button className="btn" disabled={a.cur === a.questions.length - 1} onClick={() => go(1)}>Next</button>
            <button className="btn" onClick={() => save({ ...a, flags: a.flags.includes(q.id) ? a.flags.filter(x => x !== q.id) : [...a.flags, q.id] })}>{a.flags.includes(q.id) ? "Unflag" : "Flag for review"}</button></div></div>
        <div className="card h-fit"><p className="mb-2 text-xs text-muted">Navigator</p><div className="flex flex-wrap gap-1.5">{a.questions.map((x, i) => {
          const d = (a.answers[x.id] ?? []).some(s => s.trim());
          return <button key={x.id} aria-label={`Question ${i + 1}${d ? ", answered" : ""}${a.flags.includes(x.id) ? ", flagged" : ""}`} onClick={() => save({ ...a, cur: i })}
            className={`h-8 w-8 rounded text-xs ${i === a.cur ? "ring-2 ring-accent" : ""} ${d ? "bg-accent text-white" : "border border-line"} ${a.flags.includes(x.id) ? "outline outline-2 outline-amber-500" : ""}`}>{i + 1}</button>;
        })}</div><p className="mt-2 text-xs text-muted">Filled = answered. Amber outline = flagged. Arrow keys move between questions.</p></div>
      </div>
    </div>
  );
}

export default function Mock() {
  const { ready, data } = useStore();
  const at = useAttempts();
  const [view, setView] = useState("");
  const [f, setF] = useState({ title: "", moduleId: "", topic: "", difficulty: "", count: 10, minutes: 30, sq: true, so: true, partial: true });
  const [types, setTypes] = useState<QType[]>(Object.keys(QTYPES) as QType[]);
  const [err, setErr] = useState("");
  const pool = useMemo(() => data.questions.filter(q => (!f.moduleId || q.moduleId === f.moduleId) && (!f.topic || q.topic === f.topic) && (!f.difficulty || q.difficulty === f.difficulty) && types.includes(q.type)), [data.questions, f, types]);
  if (!ready || !at.ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const active = at.items.find(a => a.status === "active");
  const shownId = view || active?.id;
  const cur = at.items.find(a => a.id === shownId);
  const topics = [...new Set(data.questions.filter(q => !f.moduleId || q.moduleId === f.moduleId).map(q => q.topic).filter(Boolean))];
  const start = async () => {
    if (active) return setErr("Finish or submit your active exam first.");
    if (!f.title.trim()) return setErr("Give the exam a title.");
    if (!types.length || f.count < 1 || f.minutes < 1) return setErr("Check the question types, count and duration.");
    if (pool.length < f.count) return setErr(`Only ${pool.length} matching question(s) in your bank, but you asked for ${f.count}.`);
    const a = makeAttempt({ title: f.title.trim(), moduleId: f.moduleId, questions: shuffle(pool).slice(0, f.count), durationMin: f.minutes, shuffleOptions: f.so, shuffleQuestions: f.sq, mrqPartial: f.partial });
    setErr(""); await at.save(a); setView(a.id);
  };
  const retake = (a: Attempt, only?: boolean) => {
    const tt = only ? a.questions.filter(q => { const m = a.marks[q.id]; return !(a.answers[q.id] ?? []).some(x => x.trim()) || (m && m.awarded !== null && m.awarded < q.marks); }) : a.questions;
    const n = makeAttempt({ title: a.title + (only ? " (retry)" : " (retake)"), moduleId: a.moduleId, questions: tt, durationMin: a.durationMin, shuffleOptions: true, shuffleQuestions: true, mrqPartial: a.mrqPartial });
    at.save(n).then(() => setView(n.id));
  };

  if (cur && cur.status === "active") return <Player a={cur} save={at.save} />;
  if (cur) return <div className="space-y-3"><button className="btn" onClick={() => setView("none")}>Back</button><Results a={cur} onSave={at.save} onRetake={() => retake(cur)} onRetry={() => retake(cur, true)} /></div>;
  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="text-xl font-semibold">Mock Examinations</h1><p className="text-sm text-muted">Built from your Question Bank. The timer uses a fixed deadline, so refreshing does not reset it.</p></div>
      {at.error && <p className="card text-sm text-red-500">{at.error}</p>}
      {active && <div className="card flex items-center justify-between text-sm"><span>Exam in progress: {active.title}</span><button className="btn btn-primary" onClick={() => setView(active.id)}>Resume</button></div>}
      <section className="card grid gap-3 sm:grid-cols-2">
        <input className="input sm:col-span-2" placeholder="Exam title" maxLength={100} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
        <select className="input" aria-label="Module" value={f.moduleId} onChange={e => setF({ ...f, moduleId: e.target.value, topic: "" })}><option value="">All modules</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code} {m.name}</option>)}</select>
        <select className="input" aria-label="Topic" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })}><option value="">All topics</option>{topics.map(t => <option key={t}>{t}</option>)}</select>
        <select className="input" aria-label="Difficulty" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}><option value="">Any difficulty</option>{DIFFS.map(d => <option key={d}>{d}</option>)}</select>
        <div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted">Questions<input className="input mt-1" type="number" min={1} max={100} value={f.count} onChange={e => setF({ ...f, count: Number(e.target.value) })} /></label>
          <label className="text-xs text-muted">Minutes<input className="input mt-1" type="number" min={1} max={300} value={f.minutes} onChange={e => setF({ ...f, minutes: Number(e.target.value) })} /></label></div>
        <div className="flex flex-wrap gap-3 text-sm sm:col-span-2">{(Object.keys(QTYPES) as QType[]).map(t => <label key={t} className="flex items-center gap-1.5"><input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter(x => x !== t) : [...types, t])} />{QTYPES[t]}</label>)}</div>
        <div className="flex flex-wrap gap-3 text-sm sm:col-span-2">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.sq} onChange={e => setF({ ...f, sq: e.target.checked })} />Randomise question order</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.so} onChange={e => setF({ ...f, so: e.target.checked })} />Randomise options</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.partial} onChange={e => setF({ ...f, partial: e.target.checked })} />Partial marks for multiple response</label></div>
        <p className="text-sm text-muted sm:col-span-2">{pool.length} matching question(s) available. Marks come from each question.</p>
        {err && <p role="alert" className="text-sm text-red-500 sm:col-span-2">{err}</p>}
        <div className="sm:col-span-2"><button className="btn btn-primary" onClick={start}>Start exam</button></div></section>
      {!data.questions.length && <p className="text-sm text-muted">Your Question Bank is empty. Add or generate questions first.</p>}
    </div>
  );
}
