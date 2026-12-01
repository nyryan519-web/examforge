"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useAttempts } from "@/lib/attempts";
import { usePractice, missedIds, topicStats, weakTopics, type PSession } from "@/lib/practice";
import { QTYPES, DIFFS, isWritten, type QType, type Question } from "@/lib/questions";
import { markQuestion, shuffle } from "@/lib/exam";

export default function Practice() {
  const { ready, data } = useStore();
  const at = useAttempts(), ps = usePractice();
  const [f, setF] = useState({ moduleId: "", topic: "", difficulty: "", count: 10, mode: "all" });
  const [types, setTypes] = useState<QType[]>(Object.keys(QTYPES) as QType[]);
  const [qs, setQs] = useState<Question[]>([]); const [idx, setIdx] = useState(0);
  const [ans, setAns] = useState<Record<string, string[]>>({}); const [chk, setChk] = useState<Record<string, boolean>>({}); const [res, setRes] = useState<Record<string, number>>({});
  const [done, setDone] = useState<PSession | null>(null); const [err, setErr] = useState(""); const [t0, setT0] = useState(0);
  const missed = useMemo(() => missedIds(ps.items, at.items), [ps.items, at.items]);
  const weak = useMemo(() => weakTopics(topicStats(ps.items, at.items)), [ps.items, at.items]);
  const pool = useMemo(() => data.questions.filter(q => (!f.moduleId || q.moduleId === f.moduleId) && (!f.topic || q.topic === f.topic) && (!f.difficulty || q.difficulty === f.difficulty) && types.includes(q.type) && (f.mode !== "missed" || missed.has(q.id)) && (f.mode !== "weak" || weak.includes(q.topic || "General"))), [data.questions, f, types, missed, weak]);
  if (!ready || !at.ready || !ps.ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const topics = [...new Set(data.questions.filter(q => !f.moduleId || q.moduleId === f.moduleId).map(q => q.topic).filter(Boolean))];

  const begin = (list: Question[]) => { setQs(list); setIdx(0); setAns({}); setChk({}); setRes({}); setDone(null); setErr(""); setT0(Date.now()); };
  const start = () => { if (!pool.length) return setErr(f.mode === "missed" ? "No previously missed questions match. Answer some questions first." : f.mode === "weak" ? "No weak topics found yet (below 70%)." : "No questions match these filters."); begin(shuffle(pool).slice(0, Math.max(1, f.count))); };
  const q = qs[idx];
  const check = () => { setChk({ ...chk, [q.id]: true }); if (!isWritten(q.type)) setRes({ ...res, [q.id]: markQuestion(q, ans[q.id], true).awarded ?? 0 }); };
  const finish = async () => {
    const items = qs.map(x => ({ qid: x.id, type: x.type, topic: x.topic || "General", difficulty: x.difficulty, moduleId: x.moduleId, max: x.marks, awarded: res[x.id] ?? 0, answered: chk[x.id] === true && res[x.id] !== undefined, text: x.text.slice(0, 300) }));
    const s: PSession = { id: crypto.randomUUID(), startedAt: t0, finishedAt: Date.now(), moduleId: f.moduleId, items };
    await ps.save(s); setDone(s); setQs([]);
  };

  if (done) {
    const got = done.items.filter(i => i.answered), aw = got.reduce((s, i) => s + i.awarded, 0), mx = got.reduce((s, i) => s + i.max, 0);
    const miss = done.items.filter(i => i.answered && i.awarded < i.max).map(i => data.questions.find(x => x.id === i.qid)).filter((x): x is Question => !!x);
    const topicsDone = Object.entries(got.reduce<Record<string, [number, number]>>((m, i) => { (m[i.topic] ??= [0, 0]); m[i.topic][0] += i.awarded; m[i.topic][1] += i.max; return m; }, {}));
    return (<div className="max-w-2xl space-y-4"><h1 className="text-xl font-semibold">Practice results</h1>
      <div className="card"><p className="text-2xl font-semibold">{aw} / {mx} <span className="text-base text-muted">({mx ? Math.round(aw / mx * 100) : 0}%)</span></p>
        <p className="text-sm text-muted">{got.length} answered, {done.items.length - got.length} skipped or unrated. Saved to your practice history.</p>
        <div className="mt-3 flex gap-2"><button className="btn btn-primary" disabled={!miss.length} onClick={() => begin(shuffle(miss))}>Retry {miss.length} missed</button><button className="btn" onClick={() => setDone(null)}>New session</button></div></div>
      <div className="card space-y-1 text-sm"><h2 className="font-medium">By topic</h2>{topicsDone.map(([k, v]) => <p key={k} className="flex justify-between"><span>{k}</span><span className="text-muted">{v[0]}/{v[1]}</span></p>)}</div></div>);
  }
  if (q) {
    const c = chk[q.id], w = isWritten(q.type), a = ans[q.id] ?? [], set = (v: string[]) => !c && setAns({ ...ans, [q.id]: v });
    const checkedN = qs.filter(x => chk[x.id]).length;
    return (<div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm"><span>Question {idx + 1} of {qs.length} · {checkedN} checked</span><button className="btn" onClick={() => confirm("End the session now? Checked questions are saved.") && finish()}>Finish</button></div>
      <div className="h-1.5 rounded bg-line"><div className="h-1.5 rounded bg-accent" style={{ width: `${checkedN / qs.length * 100}%` }} /></div>
      <div className="card space-y-3 text-sm"><p className="text-xs text-muted">{QTYPES[q.type]} · {q.difficulty} · {q.topic || "General"} · {q.marks} mark(s)</p>
        <div className="space-y-2">{q.text.split("```").map((p, i) => i % 2 ? <pre key={i} className="overflow-auto rounded-md bg-line/50 p-3 text-xs">{p.replace(/^\w*\n/, "")}</pre> : <p key={i} className="whitespace-pre-wrap">{p}</p>)}</div>
        {(q.type === "mcq" || q.type === "tf") && (q.type === "tf" ? ["true", "false"] : q.options).map(o => <label key={o} className="flex items-center gap-2"><input type="radio" name={q.id} disabled={c} checked={a[0] === o} onChange={() => set([o])} />{o}</label>)}
        {q.type === "mrq" && q.options.map(o => <label key={o} className="flex items-center gap-2"><input type="checkbox" disabled={c} checked={a.includes(o)} onChange={() => set(a.includes(o) ? a.filter(x => x !== o) : [...a, o])} />{o}</label>)}
        {q.type === "fill" && <input className="input" aria-label="Answer" disabled={c} value={a[0] ?? ""} onChange={e => set([e.target.value])} />}
        {w && <textarea className="input" rows={5} aria-label="Answer" disabled={c} value={a[0] ?? ""} onChange={e => set([e.target.value])} />}
        {!c && <button className="btn btn-primary" disabled={!a.some(x => x.trim())} onClick={check}>Check answer</button>}
        {c && <div className="space-y-1 rounded-md border border-line p-3">
          {!w && <p className={res[q.id] === q.marks ? "font-medium text-green-600" : "font-medium text-red-500"}>{res[q.id] === q.marks ? "Correct" : res[q.id] ? "Partly correct" : "Incorrect"}: {res[q.id]}/{q.marks}</p>}
          <p><span className="text-muted">{w ? "Model answer: " : "Correct answer: "}</span>{q.answer.join(" / ")}</p>
          {q.rubric && <p><span className="text-muted">Rubric: </span>{q.rubric}</p>}{q.explanation && <p><span className="text-muted">Why: </span>{q.explanation}</p>}{q.source && <p><span className="text-muted">Source: </span>{q.source}</p>}
          {w && <div className="flex flex-wrap items-center gap-2 pt-1"><span className="text-muted">How did you do?</span>{([["Missed", 0], ["Partly", 0.5], ["Got it", 1]] as const).map(([l, fr]) => <button key={l} className={`btn ${res[q.id] === q.marks * fr ? "btn-primary" : ""}`} onClick={() => setRes({ ...res, [q.id]: Math.round(q.marks * fr * 100) / 100 })}>{l}</button>)}</div>}</div>}</div>
      <div className="flex gap-2"><button className="btn" disabled={!idx} onClick={() => setIdx(idx - 1)}>Previous</button>
        {idx < qs.length - 1 ? <button className="btn" onClick={() => setIdx(idx + 1)}>{c ? "Next" : "Skip"}</button> : <button className="btn btn-primary" onClick={finish}>Finish session</button>}</div></div>);
  }
  return (<div className="max-w-3xl space-y-6"><div><h1 className="text-xl font-semibold">Practice Mode</h1><p className="text-sm text-muted">Untimed, with feedback after every question. {ps.items.length} session(s) saved.</p></div>
    {(ps.error || at.error) && <p className="card text-sm text-red-500">{ps.error || at.error}</p>}
    <section className="card grid gap-3 sm:grid-cols-2">
      <select className="input" aria-label="Module" value={f.moduleId} onChange={e => setF({ ...f, moduleId: e.target.value, topic: "" })}><option value="">All modules</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code} {m.name}</option>)}</select>
      <select className="input" aria-label="Topic" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })}><option value="">All topics</option>{topics.map(t => <option key={t}>{t}</option>)}</select>
      <select className="input" aria-label="Difficulty" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}><option value="">Any difficulty</option>{DIFFS.map(d => <option key={d}>{d}</option>)}</select>
      <input className="input" type="number" min={1} max={100} aria-label="Question count" value={f.count} onChange={e => setF({ ...f, count: Number(e.target.value) })} />
      <select className="input sm:col-span-2" aria-label="Mode" value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}><option value="all">All matching questions</option><option value="missed">Only questions I previously got wrong ({missed.size})</option><option value="weak">Only my weak topics ({weak.length}{weak.length ? ": " + weak.slice(0, 3).join(", ") : ""})</option></select>
      <div className="flex flex-wrap gap-3 text-sm sm:col-span-2">{(Object.keys(QTYPES) as QType[]).map(t => <label key={t} className="flex items-center gap-1.5"><input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter(x => x !== t) : [...types, t])} />{QTYPES[t]}</label>)}</div>
      <p className="text-sm text-muted sm:col-span-2">{pool.length} matching question(s).</p>{err && <p role="alert" className="text-sm text-red-500 sm:col-span-2">{err}</p>}
      <div className="sm:col-span-2"><button className="btn btn-primary" onClick={start}>Start practice</button></div></section></div>);
}
