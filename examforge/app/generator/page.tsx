"use client";
import { useState } from "react";
import { Copy, Import } from "lucide-react";
import { useStore } from "@/lib/store";
import { QTYPES, DIFFS, buildPrompt, parseImport, type QType, type Diff } from "@/lib/questions";

export default function Generator() {
  const { ready, data, update } = useStore();
  const [moduleId, setModuleId] = useState("");
  const [topic, setTopic] = useState("");
  const [source, setSource] = useState("");
  const [count, setCount] = useState(10);
  const [types, setTypes] = useState<QType[]>(["mcq", "short"]);
  const [difficulty, setDifficulty] = useState<Diff>("intermediate");
  const [marks, setMarks] = useState(2);
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;

  const make = () => {
    if (!source.trim()) return setMsg({ ok: false, text: "Paste some study material first." });
    if (!types.length) return setMsg({ ok: false, text: "Pick at least one question type." });
    setPrompt(buildPrompt({ source: source.slice(0, 20000), topic: topic.trim(), count, types, difficulty, marks })); setMsg(null);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); setMsg({ ok: true, text: "Prompt copied." }); }
    catch { setMsg({ ok: false, text: "Copy failed. Select the text and copy it manually." }); }
  };
  const importReply = () => {
    const r = parseImport(reply, data.questions, moduleId, new Set(data.modules.map(m => m.id)));
    if (r.added.length) update(d => ({ ...d, questions: [...d.questions, ...r.added] }));
    if (r.added.length) setReply("");
    setMsg({ ok: r.added.length > 0, text: `Imported ${r.added.length}, skipped ${r.skipped} duplicates, ${r.errors.length} invalid.${r.errors.length ? " " + r.errors.slice(0, 3).join(" ") : ""}` });
  };
  const toggle = (t: QType) => setTypes(types.includes(t) ? types.filter(x => x !== t) : [...types, t]);

  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="text-xl font-semibold">Question Generator</h1>
        <p className="text-sm text-muted">Manual AI mode. Build a prompt, run it in Claude, ChatGPT or Gemini, then paste the JSON reply back. No API key needed.</p></div>
      <section className="card space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <select className="input" aria-label="Module" value={moduleId} onChange={e => setModuleId(e.target.value)}>
            <option value="">No module</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code} {m.name}</option>)}</select>
          <input className="input" placeholder="Topic (optional)" maxLength={60} value={topic} onChange={e => setTopic(e.target.value)} />
        </div>
        <textarea className="input" rows={8} placeholder="Paste your lecture notes or study material (up to 20,000 characters)" value={source} onChange={e => setSource(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-muted">Questions<input className="input mt-1" type="number" min={1} max={30} value={count} onChange={e => setCount(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} /></label>
          <label className="text-xs text-muted">Difficulty<select className="input mt-1" value={difficulty} onChange={e => setDifficulty(e.target.value as Diff)}>{DIFFS.map(d => <option key={d}>{d}</option>)}</select></label>
          <label className="text-xs text-muted">Marks each (total {count * marks})<input className="input mt-1" type="number" min={1} max={20} value={marks} onChange={e => setMarks(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} /></label>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">{(Object.keys(QTYPES) as QType[]).map(t =>
          <label key={t} className="flex items-center gap-1.5"><input type="checkbox" checked={types.includes(t)} onChange={() => toggle(t)} />{QTYPES[t]}</label>)}</div>
        <button className="btn btn-primary" onClick={make}>Build prompt</button>
      </section>
      {prompt && <section className="card space-y-3">
        <p className="text-sm text-muted">Privacy: this prompt contains your pasted material. Only paste it into a service you are comfortable sharing it with.</p>
        <textarea className="input font-mono text-xs" rows={10} readOnly value={prompt} />
        <button className="btn" onClick={copy}><Copy size={16} />Copy prompt</button></section>}
      <section className="card space-y-3"><h2 className="text-sm font-medium">Paste the AI reply</h2>
        <textarea className="input font-mono text-xs" rows={6} placeholder="Paste the JSON array here" value={reply} onChange={e => setReply(e.target.value)} />
        <button className="btn btn-primary" disabled={!reply.trim()} onClick={importReply}><Import size={16} />Validate and import</button></section>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-muted" : "text-red-500"}`}>{msg.text}</p>}
    </div>
  );
}
