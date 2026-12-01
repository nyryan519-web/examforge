"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAttempts } from "@/lib/attempts";
import { totals, makeAttempt, type Attempt } from "@/lib/exam";
import Results from "@/components/exam-results";

export default function History() {
  const { ready, data } = useStore();
  const at = useAttempts();
  const router = useRouter();
  const [q, setQ] = useState(""); const [fm, setFm] = useState(""); const [open, setOpen] = useState(""); const [msg, setMsg] = useState("");
  if (!ready || !at.ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const done = at.items.filter(a => a.status === "submitted");
  const shown = done.filter(a => (!fm || a.moduleId === fm) && a.title.toLowerCase().includes(q.toLowerCase()));
  const sel = done.find(a => a.id === open);
  const retake = async (a: Attempt, only: boolean) => {
    if (at.items.some(x => x.status === "active")) return setMsg("Finish your active exam first.");
    const qs = only ? a.questions.filter(x => { const m = a.marks[x.id]; return !(a.answers[x.id] ?? []).some(s => s.trim()) || (m && m.awarded !== null && m.awarded < x.marks); }) : a.questions;
    await at.save(makeAttempt({ title: a.title + (only ? " (retry)" : " (retake)"), moduleId: a.moduleId, questions: qs, durationMin: a.durationMin, shuffleOptions: true, shuffleQuestions: true, mrqPartial: a.mrqPartial }));
    router.push("/mock-exams");
  };
  const exportA = (a: Attempt) => { const url = URL.createObjectURL(new Blob([JSON.stringify({ ...a, summary: totals(a) }, null, 2)], { type: "application/json" })); Object.assign(document.createElement("a"), { href: url, download: `exam-${a.id.slice(0, 8)}.json` }).click(); URL.revokeObjectURL(url); };
  if (sel) return <div className="space-y-3"><button className="btn" onClick={() => setOpen("")}>Back to history</button><Results a={sel} onSave={at.save} onRetake={() => retake(sel, false)} onRetry={() => retake(sel, true)} /></div>;
  return (
    <div className="space-y-6">
      <div><h1 className="text-xl font-semibold">Exam History</h1><p className="text-sm text-muted">Each attempt keeps its own copy of the questions, so editing the Question Bank never changes old results.</p></div>
      {msg && <p role="status" className="text-sm text-red-500">{msg}</p>}{at.error && <p className="text-sm text-red-500">{at.error}</p>}
      {done.length > 0 && <div className="grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Search by title" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input" aria-label="Module" value={fm} onChange={e => setFm(e.target.value)}><option value="">All modules</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}</select></div>}
      <div className="space-y-2">{shown.map(a => {
        const t = totals(a), prev = done.filter(x => x.title.replace(/ \((retake|retry)\)$/, "") === a.title.replace(/ \((retake|retry)\)$/, "") && x.startedAt < a.startedAt).sort((x, y) => y.startedAt - x.startedAt)[0];
        const d = prev ? Math.round((t.pct - totals(prev).pct) * 10) / 10 : null;
        return <div key={a.id} className="card flex flex-wrap items-center justify-between gap-2 text-sm"><div><p className="font-medium">{a.title}</p>
          <p className="text-xs text-muted">{new Date(a.startedAt).toLocaleString()} · {t.awarded}/{t.max} ({t.pct}%){t.pending ? ` · ${t.pending} pending` : ""}{d !== null && ` · ${d >= 0 ? "+" : ""}${d}% vs previous attempt`}</p></div>
          <div className="flex gap-1"><button className="btn" onClick={() => setOpen(a.id)}>Review</button><button className="btn" onClick={() => retake(a, false)}>Retake</button>
            <button className="btn" aria-label="Export" onClick={() => exportA(a)}><Download size={14} /></button>
            <button className="btn" aria-label="Delete" onClick={() => confirm(`Delete "${a.title}"?`) && at.remove(a.id)}><Trash2 size={14} /></button></div></div>;
      })}{!done.length && <div className="card py-10 text-center text-sm"><p className="font-medium">No completed exams yet</p><p className="mt-1 text-muted">Finished mock exams appear here.</p></div>}</div>
    </div>
  );
}
