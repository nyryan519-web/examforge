# ExamForge AI progress

Current phase: 2 done except direct AI mode. Schema version 2 (v1 data migrates). Materials live in IndexedDB (`examforge-idb`), everything else in localStorage key `examforge:data:v1`.

## Done
- Phase 1/1.1: shell, modules, real-data dashboard, settings, export/import/reset.
- Question Bank, Question Generator (manual AI mode, prompt-injection guard, privacy note).
- Study Materials: drag and drop, multi-file, PDF/DOCX/PPTX/TXT/MD/ZIP extraction, IndexedDB storage, module/week/topic, search, filter, preview, rename, delete, per-file error reporting, scanned-PDF detection.
- Generator can use selected materials as the source.
- Security: ZIP limits (40 files, 40 MB expanded, no nested), 15 MB file cap, text capped at 500k chars, content rendered as text only.
- Dependencies: Next 16.4.6, React 19, Recharts 3, lucide-react 1.x. `npm audit --omit=dev`: 0 vulnerabilities.

## Remaining (in priority order)
4. Practice mode.
5. Mock exam builder, timer, resume, marking (MCQ/MRQ/TF/fill, self-assessment, manual AI marking), results.
6. Exam history and analytics.
7. Flashcards and spaced repetition.
8. AI tutor (manual workflow) and study planner.
9. Direct AI providers (server route, rate limit) and optional Supabase.
10. Remaining hardening, materials in backup, schema migration for IndexedDB.
Sidebar items still marked "Soon": Mock Examinations, Exam History, Flashcards, AI Tutor, Performance Analytics.

## Known issues
- Questions share the ~5 MB localStorage limit.
- Materials are not in the JSON backup and are not removed by Reset all data.
- OCR for scanned PDFs is not supported.
- Recharts 3 and lucide 1.x upgrade built cleanly but charts were not checked in a browser.

## Testing
- `npm test`: 14 data tests and 11 extraction tests pass (DOCX, PPTX, TXT, PDF, ZIP, ZIP limits, corrupt and unsupported files). `tsc` and `next build` pass.
- Not tested in a browser: drag and drop, IndexedDB persistence across refresh, forms, responsive layout, Vercel deploy on the new Next version.

## Next step
Practice mode on top of the question bank, then the exam builder and marking engine.
