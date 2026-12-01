"use client";
import { useMemo, useRef, useState } from "react";
import { Plus, Pencil, Trash2, Download, Upload, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { QTYPES, DIFFS, cleanQuestion, norm, parseImport, type QType, type Question } from "@/lib/questions";

const blank = { moduleId: "", type: "mcq" as QType, difficulty: "intermediate", topic: "", text: "", options: "", answer: "", tf: "true", marks: 1, explanation: "", source: "", rubric: "" };
const lines = (t: string) => t.split("\n").map(x => x.trim()).filter(Boolean);

export default function Bank() {
  const { ready, data, update } = useStore();
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [q, setQ] = useState(""); const [fm, setFm] = useState(""); const [ft, setFt] = useState(""); const [fd, setFd] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => data.questions.filter(x =>
    (!fm || x.moduleId === fm) && (!ft || x.type === ft) && (!fd || x.difficulty === fd) &&
    (!q || (x.text + " " + x.topic).toLowerCase().includes(q.toLowerCase()))), [data.questions, q, fm, ft, fd]);
  if (!ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const choice = f.type === "mcq" || f.type === "mrq";
  const modName = (id: string) => data.modules.find(m => m.id === id)?.code ?? "No module";

  const open = (x?: Question) => {
    setF(x ? { moduleId: x.moduleId, type: x.type, difficulty: x.difficulty, topic: x.topic, text: x.text, options: x.options.join("\n"),
      answer: x.type === "tf" ? "" : x.answer.join("\n"), tf: x.type === "tf" ? x.answer[0] : "true", marks: x.marks, explanation: x.explanation, source: x.source, rubric: x.rubric } : blank);
    setEditing(x?.id ?? null); setShow(true); setMsg(null);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cleanQuestion({ ...f, id: editing ?? undefined, options: lines(f.options), answer: f.type === "tf" ? [f.tf] : lines(f.answer) });
    if (typeof c === "string") return setMsg({ ok: false, text: `Cannot save: ${c}` });
    if (data.questions.some(x => x.id !== editing && norm(x.text) === norm(c.text))) return setMsg({ ok: false, text: "A question with the same text already exists." });
    update(d => ({ ...d, questions: editing ? d.questions.map(x => x.id === editing ? c : x) : [...d.questions, c] }));
    setShow(false); setEditing(null); setMsg({ ok: true, text: "Question saved." });
  };
  const del = (ids: string[]) => confirm(`Delete ${ids.length} question(s)?`) && (update(d => ({ ...d, questions: d.questions.filter(x => !ids.includes(x.id)) })), setSel(new Set()));
  const exportQ = () => {
    const list = sel.size ? data.questions.filter(x => sel.has(x.id)) : shown;
    const url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "examforge-questions.json" }).click(); URL.revokeObjectURL(url);
  };
  const importQ = async (fl?: File) => {
    if (!fl) return;
    if (fl.size > 2_000_000) setMsg({ ok: false, text: "File is larger than 2 MB." });
    else {
      const r = parseImport(await fl.text(), data.questions, "", new Set(data.modules.map(m => m.id)));
      if (r.added.length) update(d => ({ ...d, questions: [...d.questions, ...r.added] }));
      setMsg({ ok: r.added.length > 0, text: `Imported ${r.added.length}, skipped ${r.skipped} duplicates, ${r.errors.length} invalid. ${r.errors.slice(0, 3).join(" ")}` });
    }
    if (file.current) file.current.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-xl font-semibold">Question Bank</h1><p className="text-sm text-muted">{data.questions.length} questions saved in this browser.</p></div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => file.current?.click()}><Upload size={16} />Import</button>
          <button className="btn" onClick={exportQ} disabled={!shown.length}><Download size={16} />Export {sel.size ? "selected" : "shown"}</button>
          <button className="btn btn-primary" onClick={() => open()}><Plus size={16} />New question</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => importQ(e.target.files?.[0])} /></div>
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-muted" : "text-red-500"}`}>{msg.text}</p>}
      {show && <form onSubmit={save} className="card grid gap-3 sm:grid-cols-4">
        <select className="input" aria-label="Module" value={f.moduleId} onChange={e => setF({ ...f, moduleId: e.target.value })}><option value="">No module</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}</select>
        <select className="input" aria-label="Type" value={f.type} onChange={e => setF({ ...f, type: e.target.value as QType })}>{(Object.keys(QTYPES) as QType[]).map(t => <option key={t} value={t}>{QTYPES[t]}</option>)}</select>
        <select className="input" aria-label="Difficulty" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}>{DIFFS.map(d => <option key={d}>{d}</option>)}</select>
        <input className="input" type="number" min={1} max={100} aria-label="Marks" value={f.marks} onChange={e => setF({ ...f, marks: Number(e.target.value) })} />
        <input className="input sm:col-span-4" placeholder="Topic (optional)" maxLength={60} value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} />
        <textarea className="input sm:col-span-4" rows={3} placeholder={f.type === "fill" ? "Question text. Use ____ for the blank." : "Question text"} required value={f.text} onChange={e => setF({ ...f, text: e.target.value })} />
        {choice && <textarea className="input sm:col-span-4" rows={4} placeholder="Options, one per line" value={f.options} onChange={e => setF({ ...f, options: e.target.value })} />}
        {f.type === "tf" ? <select className="input sm:col-span-4" aria-label="Correct answer" value={f.tf} onChange={e => setF({ ...f, tf: e.target.value })}><option value="true">True</option><option value="false">False</option></select>
          : <textarea className="input sm:col-span-4" rows={2} placeholder={choice ? "Correct option text, one per line (must match an option exactly)" : f.type === "fill" ? "Accepted answers, one per line" : "Model answer"} value={f.answer} onChange={e => setF({ ...f, answer: e.target.value })} />}
        <textarea className="input sm:col-span-4" rows={2} placeholder="Explanation (optional)" value={f.explanation} onChange={e => setF({ ...f, explanation: e.target.value })} />
        <input className="input sm:col-span-2" placeholder="Source reference (optional)" value={f.source} onChange={e => setF({ ...f, source: e.target.value })} />
        <input className="input sm:col-span-2" placeholder="Marking rubric (optional)" value={f.rubric} onChange={e => setF({ ...f, rubric: e.target.value })} />
        <div className="flex gap-2 sm:col-span-4"><button className="btn btn-primary">{editing ? "Save changes" : "Add question"}</button>
          <button type="button" className="btn" onClick={() => setShow(false)}><X size={16} />Cancel</button></div></form>}
      {data.questions.length > 0 && <div className="grid gap-2 sm:grid-cols-4">
        <input className="input" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input" aria-label="Filter module" value={fm} onChange={e => setFm(e.target.value)}><option value="">All modules</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}</select>
        <select className="input" aria-label="Filter type" value={ft} onChange={e => setFt(e.target.value)}><option value="">All types</option>{(Object.keys(QTYPES) as QType[]).map(t => <option key={t} value={t}>{QTYPES[t]}</option>)}</select>
        <select className="input" aria-label="Filter difficulty" value={fd} onChange={e => setFd(e.target.value)}><option value="">All difficulties</option>{DIFFS.map(d => <option key={d}>{d}</option>)}</select></div>}
      {shown.length > 0 && <div className="flex items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={shown.every(x => sel.has(x.id))} onChange={e => setSel(e.target.checked ? new Set(shown.map(x => x.id)) : new Set())} />Select all shown</label>
        {sel.size > 0 && <button className="btn text-red-500" onClick={() => del([...sel])}><Trash2 size={14} />Delete {sel.size}</button>}</div>}
      <div className="space-y-2">{shown.map(x => (
        <div key={x.id} className="card flex gap-3">
          <input type="checkbox" aria-label="Select" checked={sel.has(x.id)} onChange={() => setSel(s => { const n = new Set(s); n.has(x.id) ? n.delete(x.id) : n.add(x.id); return n; })} />
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="text-xs text-muted">{modName(x.moduleId)} · {QTYPES[x.type]} · {x.difficulty} · {x.marks} mark{x.marks > 1 ? "s" : ""}{x.topic && ` · ${x.topic}`}</p>
            <p className="whitespace-pre-wrap">{x.text}</p>
            <details className="text-muted"><summary className="cursor-pointer">Answer</summary>
              {x.options.length > 0 && <ul className="mt-1">{x.options.map(o => <li key={o}>{x.answer.includes(o) ? "✓" : "·"} {o}</li>)}</ul>}
              {!x.options.length && <p className="mt-1">{x.answer.join(" / ")}</p>}
              {x.explanation && <p className="mt-1">Why: {x.explanation}</p>}{x.source && <p>Source: {x.source}</p>}{x.rubric && <p>Rubric: {x.rubric}</p>}</details></div>
          <div className="flex gap-1 self-start"><button className="btn" aria-label="Edit" onClick={() => open(x)}><Pencil size={14} /></button>
            <button className="btn" aria-label="Delete" onClick={() => del([x.id])}><Trash2 size={14} /></button></div></div>))}
        {!data.questions.length && !show && <div className="card py-10 text-center text-sm"><p className="font-medium">No questions yet</p>
          <p className="mt-1 text-muted">Add one by hand, import JSON, or build a prompt in the Question Generator.</p></div>}
        {data.questions.length > 0 && !shown.length && <p className="py-6 text-center text-sm text-muted">No questions match your filters.</p>}</div>
    </div>
  );
}
