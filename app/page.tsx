"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { ScoreChart, ProgressChart } from "@/components/overview-charts";

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-6 text-center text-sm text-muted">{children}</p>;
const daysUntil = (d: string) => Math.round((new Date(d + "T00:00:00").getTime() - new Date(new Date().toLocaleDateString("en-CA") + "T00:00:00").getTime()) / 864e5);

export default function Overview() {
  const { ready, data } = useStore();
  if (!ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const { modules, exams, settings } = data;
  const upcoming = modules.filter(m => m.examDate && daysUntil(m.examDate) >= 0).sort((a, b) => a.examDate.localeCompare(b.examDate));
  const avg = exams.length ? Math.round(exams.reduce((s, e) => s + e.score, 0) / exams.length) : null;
  const answered = exams.reduce((s, e) => s + e.questions, 0);
  const trend = [...exams].sort((a, b) => a.date.localeCompare(b.date)).map(e => ({ label: e.date.slice(5), score: e.score }));
  const perModule = modules.map(m => {
    const es = exams.filter(e => e.moduleId === m.id);
    return { m, avg: es.length ? es.reduce((s, e) => s + e.score, 0) / es.length : null };
  }).filter((x): x is { m: typeof modules[number]; avg: number } => x.avg !== null);
  const strongest = [...perModule].sort((a, b) => b.avg - a.avg).slice(0, 3);
  const recs: string[] = [
    ...perModule.filter(x => x.avg < 70).sort((a, b) => a.avg - b.avg).map(x => `${x.m.code}: average ${Math.round(x.avg)}%, worth more practice.`),
    ...upcoming.filter(m => daysUntil(m.examDate) <= 14 && m.progress < 50).map(m => `${m.code}: exam in ${daysUntil(m.examDate)} days with ${m.progress}% studied.`),
  ].slice(0, 5);
  const stats: [string, string][] = [["Average practice score", avg === null ? "No data yet" : `${avg}%`], ["Questions answered", String(answered)], ["Mock exams completed", String(exams.length)]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-xl font-semibold">{settings.displayName ? `Welcome back, ${settings.displayName}` : "Overview"}</h1>
          <p className="text-sm text-muted">Everything here comes from your own data, stored in this browser.</p></div>
        <div className="flex gap-2">
          <Link href="/generator" className="btn">Generate questions</Link>
          <Link href="/question-bank" className="btn btn-primary">Question bank</Link></div>
      </div>
      {!modules.length && (
        <div className="card text-sm"><p className="font-medium">Start by adding your first module</p>
          <p className="mt-1 text-muted">Add a module with its exam date and this dashboard fills in. Want to look around first? You can load sample data in Settings.</p>
          <div className="mt-3 flex gap-2"><Link href="/modules" className="btn btn-primary">Add a module</Link><Link href="/settings" className="btn">Settings</Link></div></div>)}
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([l, v]) => <div key={l} className="card"><p className="text-xs text-muted">{l}</p><p className={`mt-1 font-semibold ${v === "No data yet" ? "text-base text-muted" : "text-2xl"}`}>{v}</p></div>)}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 text-sm font-medium">Score trend</h2>
          {trend.length ? <ScoreChart data={trend} /> : <Empty>No completed exams yet. Scores will appear here.</Empty>}</div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Study progress by module (%)</h2>
          {modules.length ? <ProgressChart data={modules.map(m => ({ code: m.code, progress: m.progress, color: m.color }))} /> : <Empty>No modules yet.</Empty>}</div>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="card"><h2 className="mb-3 text-sm font-medium">Upcoming exams</h2>
          {upcoming.length ? <ul className="space-y-2 text-sm">{upcoming.map(m => <li key={m.id} className="flex justify-between gap-2">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: m.color }} />{m.code} {m.name}</span>
            <span className="shrink-0 text-muted">{m.examDate} ({daysUntil(m.examDate)}d)</span></li>)}</ul>
            : <Empty>No upcoming exams. Set an exam date on a module.</Empty>}</div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Strongest modules</h2>
          {strongest.length ? <ul className="space-y-1 text-sm">{strongest.map(x => <li key={x.m.id} className="flex justify-between"><span>{x.m.code} {x.m.name}</span><span className="text-muted">{Math.round(x.avg)}%</span></li>)}</ul>
            : <Empty>No data yet.</Empty>}</div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Revision suggestions</h2>
          {recs.length ? <ul className="space-y-1 text-sm">{recs.map(r => <li key={r}>{r}</li>)}</ul> : <Empty>Nothing to flag yet.</Empty>}</div>
      </div>
    </div>
  );
}
