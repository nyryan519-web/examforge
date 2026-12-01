"use client";
import { useState } from "react";
import { QTYPES, isWritten } from "@/lib/questions";
import { totals, selfMark, buildMarkingPrompt, parseAiMarks, applyAiMarks, type Attempt } from "@/lib/exam";

const fmt = (ms: number) => `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
export default function Results({ a, onSave, onRetake, onRetry }: { a: Attempt; onSave: (a: Attempt) => void; onRetake: () => void; onRetry: () => void }) {
  const t = totals(a);
  const [p, setP] = useState(""); const [reply, setReply] = useState(""); const [prev, setPrev] = useState<ReturnType<typeof parseAiMarks> | null>(null);
  const writtenN = a.questions.filter(q => isWritten(q.type) && (a.answers[q.id] ?? []).some(s => s.trim())).length;
  const weak = Object.entries(t.byTopic).filter(([, v]) => v.max && v.aw / v.max < 0.7).sort((x, y) => x[1].aw / x[1].max - y[1].aw / y[1].max);
  return (
    <div className="space-y-4">
      <div className="card"><h2 className="font-semibold">{a.title}</h2>
        <p className="mt-1 text-2xl font-semibold">{t.awarded} / {t.max} <span className="text-base text-muted">({t.pct}%)</span></p>
        <p className="text-sm text-muted">{t.pending ? `${t.pending} written answer(s) still need marking, so this score is provisional.` : "Marking complete."}{t.ai ? " Includes AI-assessed estimates." : ""} Time taken: {a.submittedAt ? fmt(a.submittedAt - a.startedAt) : "n/a"}.</p>
        <p className="text-sm text-muted">{t.correct} correct · {t.incorrect} incorrect · {t.unanswered} unanswered</p>
        <div className="mt-3 flex gap-2"><button className="btn" onClick={onRetake}>Retake</button><button className="btn" disabled={!t.incorrect && !t.unanswered} onClick={onRetry}>Retry incorrect</button></div></div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card text-sm"><h3 className="mb-2 font-medium">By topic</h3>{Object.entries(t.byTopic).map(([k, v]) => <p key={k} className="flex justify-between"><span>{k}</span><span className="text-muted">{v.aw}/{v.max}</span></p>)}{!Object.keys(t.byTopic).length && <p className="text-muted">No marked questions yet.</p>}</div>
        <div className="card text-sm"><h3 className="mb-2 font-medium">Revise</h3>{weak.map(([k, v]) => <p key={k}>{k}: {Math.round(v.aw / v.max * 100)}%</p>)}{!weak.length && <p className="text-muted">No weak topics found in the marked questions.</p>}</div></div>
      {writtenN > 0 && <div className="card space-y-2 text-sm"><h3 className="font-medium">AI-assisted marking (free, manual)</h3>
        <p className="text-muted">Copy the prompt into Claude, ChatGPT or Gemini, then paste its JSON reply. AI marks are estimates and your answers are shared with that service.</p>
        <button className="btn" onClick={() => setP(buildMarkingPrompt(a))}>Build marking prompt</button>
        {p && <><textarea className="input font-mono text-xs" rows={6} readOnly value={p} /><button className="btn" onClick={() => navigator.clipboard.writeText(p).catch(() => {})}>Copy prompt</button></>}
        <textarea className="input font-mono text-xs" rows={4} placeholder="Paste the JSON marking result" value={reply} onChange={e => { setReply(e.target.value); setPrev(null); }} />
        <button className="btn" disabled={!reply.trim()} onClick={() => setPrev(parseAiMarks(reply, a))}>Validate</button>
        {prev && <div className="space-y-1">{prev.errors.map((x, i) => <p key={i} className="text-red-500">{x}</p>)}
          {prev.marks.map(x => { const n = a.questions.findIndex(q => q.id === x.id); return <p key={x.id}>Q{n + 1}: {x.marks}/{a.questions[n].marks} <span className="text-muted">{x.feedback}</span></p>; })}
          {prev.marks.length > 0 && <div className="flex gap-2"><button className="btn btn-primary" onClick={() => { onSave(applyAiMarks(a, prev.marks)); setPrev(null); setReply(""); }}>Apply {prev.marks.length} mark(s)</button><button className="btn" onClick={() => setPrev(null)}>Discard</button></div>}</div>}</div>}
      {a.questions.map((q, i) => {
        const m = a.marks[q.id] ?? { awarded: null, by: "pending" as const }, ans = a.answers[q.id] ?? [];
        const label = m.by === "auto" ? "Auto-marked" : m.by === "self" ? "Self-assessed" : m.by === "ai" ? "AI-assessed (estimate)" : "Pending";
        return (<div key={q.id} className="card space-y-1 text-sm">
          <p className="text-xs text-muted">Q{i + 1} · {QTYPES[q.type]} · {q.topic || "General"} · {label} · {m.awarded ?? "?"}/{q.marks}</p>
          <p className="whitespace-pre-wrap">{q.text}</p>
          <p><span className="text-muted">Your answer: </span>{ans.length ? ans.join(" / ") : "No answer"}</p>
          <p><span className="text-muted">{isWritten(q.type) ? "Model answer: " : "Correct: "}</span>{q.answer.join(" / ")}</p>
          {q.rubric && <p><span className="text-muted">Rubric: </span>{q.rubric}</p>}{q.explanation && <p><span className="text-muted">Why: </span>{q.explanation}</p>}{m.feedback && <p><span className="text-muted">AI feedback (estimate): </span>{m.feedback}</p>}
          {isWritten(q.type) && ans.some(x => x.trim()) && <label className="flex items-center gap-2 pt-1">Your marks (0 to {q.marks}):
            <input className="input w-20" type="number" min={0} max={q.marks} step={0.5} value={m.awarded ?? ""} onChange={e => e.target.value !== "" && onSave({ ...a, marks: { ...a.marks, [q.id]: selfMark(q, Number(e.target.value)) } })} /></label>}
        </div>);
      })}
    </div>
  );
}
