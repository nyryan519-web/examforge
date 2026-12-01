import Link from "next/link";
import { DEMO_MODULES, DEMO_TOPICS } from "@/lib/demo";
import { ScoreChart, ProgressChart } from "@/components/overview-charts";

export default function Overview() {
  const next = [...DEMO_MODULES].sort((a, b) => a.examDate.localeCompare(b.examDate));
  const stats = [["Avg practice score", "63%"], ["Questions answered", "412"], ["Mock exams done", "5"]];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-xl font-semibold">Overview</h1>
          <p className="text-sm text-muted">Demonstration data. Nothing here is real yet.</p></div>
        <div className="flex gap-2">
          <Link href="/generator" className="btn">Generate questions</Link>
          <Link href="/mock-exams" className="btn btn-primary">Start exam</Link></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([l, v]) => <div key={l} className="card"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-2xl font-semibold">{v}</p></div>)}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 text-sm font-medium">Score trend</h2><ScoreChart /></div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Study progress by module (%)</h2><ProgressChart /></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="card"><h2 className="mb-3 text-sm font-medium">Upcoming exams</h2>
          <ul className="space-y-2 text-sm">{next.map(m => <li key={m.id} className="flex justify-between"><span>{m.code} {m.name}</span><span className="text-muted">{m.examDate}</span></li>)}</ul></div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Strongest topics</h2>
          <ul className="space-y-1 text-sm">{DEMO_TOPICS.strong.map(t => <li key={t}>{t}</li>)}</ul></div>
        <div className="card"><h2 className="mb-3 text-sm font-medium">Needs revision</h2>
          <ul className="space-y-1 text-sm">{DEMO_TOPICS.weak.map(t => <li key={t}>{t}</li>)}</ul></div>
      </div>
    </div>
  );
}
