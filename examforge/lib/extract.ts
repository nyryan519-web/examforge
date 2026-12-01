import JSZip from "jszip";
export type Extracted = { name: string; kind: string; text: string; error?: string };
export const MAX_FILE = 15_000_000, MAX_UNZIPPED = 40_000_000, MAX_ENTRIES = 40, MAX_TEXT = 500_000, MAX_PDF_PAGES = 300;
export const EXTS = ["pdf", "docx", "pptx", "txt", "md", "zip"];
const ext = (n: string) => n.split(".").pop()?.toLowerCase() ?? "";
const ents = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const clean = (t: string) => ents(t).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

async function openZip(buf: ArrayBuffer) {
  const z = await JSZip.loadAsync(buf);
  const files = Object.values(z.files).filter(f => !f.dir);
  if (files.length > MAX_ENTRIES) throw new Error(`Archive has more than ${MAX_ENTRIES} files.`);
  const total = files.reduce((s, f) => s + ((f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0), 0);
  if (total > MAX_UNZIPPED) throw new Error("Archive expands to more than 40 MB, refusing to extract.");
  return z;
}
async function docx(buf: ArrayBuffer) {
  const f = (await openZip(buf)).file("word/document.xml");
  if (!f) throw new Error("Not a valid DOCX file.");
  return clean((await f.async("string")).replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, "\t").replace(/<[^>]+>/g, ""));
}
async function pptx(buf: ArrayBuffer) {
  const z = await openZip(buf);
  const slides = z.file(/^ppt\/slides\/slide\d+\.xml$/).sort((a, b) => parseInt(a.name.replace(/\D/g, "")) - parseInt(b.name.replace(/\D/g, "")));
  if (!slides.length) throw new Error("Not a valid PPTX file.");
  const parts: string[] = [];
  for (const [i, s] of slides.entries()) parts.push(`--- Slide ${i + 1} ---\n` + clean((await s.async("string")).replace(/<\/a:p>/g, "\n").replace(/<[^>]+>/g, "")));
  return parts.join("\n\n");
}
async function pdf(buf: ArrayBuffer) {
  const p = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (typeof window !== "undefined") p.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await p.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const out: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, MAX_PDF_PAGES); i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    out.push(c.items.map(it => ("str" in it ? it.str + ("hasEOL" in it && it.hasEOL ? "\n" : " ") : "")).join(""));
  }
  return clean(out.join("\n\n"));
}
async function one(name: string, buf: ArrayBuffer): Promise<Extracted> {
  const kind = ext(name);
  try {
    if (!EXTS.includes(kind)) throw new Error("Unsupported file type.");
    if (kind === "zip") throw new Error("Nested archives are not supported.");
    if (buf.byteLength > MAX_FILE) throw new Error("File is larger than 15 MB.");
    const text = kind === "docx" ? await docx(buf) : kind === "pptx" ? await pptx(buf) : kind === "pdf" ? await pdf(buf) : clean(new TextDecoder().decode(buf));
    if (text.length < 20) throw new Error(kind === "pdf" ? "No readable text. This looks like a scanned PDF; OCR is not supported." : "No readable text found.");
    return { name, kind, text: text.slice(0, MAX_TEXT) };
  } catch (e) { return { name, kind, text: "", error: e instanceof Error ? e.message : "Extraction failed." }; }
}
export async function extractBuffer(name: string, buf: ArrayBuffer): Promise<Extracted[]> {
  if (ext(name) !== "zip") return [await one(name, buf)];
  try {
    const z = await openZip(buf);
    const out: Extracted[] = [];
    for (const f of Object.values(z.files)) {
      if (f.dir || /(^|\/)(__MACOSX|\.)/.test(f.name)) continue;
      out.push(await one(`${name}/${f.name}`, await f.async("arraybuffer")));
    }
    return out;
  } catch (e) { return [{ name, kind: "zip", text: "", error: e instanceof Error ? e.message : "Could not read ZIP." }]; }
}
