import { notFound } from "next/navigation";
import { NAV } from "@/lib/nav";
export function generateStaticParams() { return NAV.filter(n => n.slug && n.slug !== "modules" && !["settings","generator","question-bank","materials","mock-exams","history","practice"].includes(n.slug)).map(n => ({ slug: n.slug })); }
export default function Placeholder({ params }: { params: { slug: string } }) {
  const item = NAV.find(n => n.slug === params.slug);
  if (!item) notFound();
  return (<div className="space-y-2"><h1 className="text-xl font-semibold">{item.label}</h1>
    <p className="text-sm text-muted">Not built yet. Planned for Phase {item.phase}.</p></div>);
}
