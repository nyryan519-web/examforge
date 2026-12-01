# ExamForge AI progress

Current phase: 2 (partly done). Data schema is version 2; old version 1 data loads and gains `questions: []`.

## Done
- Phase 1 and 1.1: shell, modules, dashboard from real data, settings, export/import/reset, localStorage.
- Question Bank: manual create/edit/delete, JSON import/export with validation, duplicate detection, search and filters, bulk select and delete, explanations, sources, rubrics.
- Question Generator (manual AI mode): prompt builder with injection guard and privacy note, JSON reply import.
- Questions are included in Settings export/import/reset.

## Remaining
- Phase 2: Study Materials (IndexedDB, PDF/DOCX/PPTX/TXT/ZIP extraction, previews), generator reading selected materials, week/lesson/topic organisation, direct AI provider architecture and server route with rate limiting.
- Phase 3: exam builder, exam player (timer, resume, flags), marking (MCQ/MRQ/TF/fill, self-assessment, manual AI marking), results, history.
- Phase 4: flashcards, adaptive learning, AI tutor, analytics, study planner.
- Phase 5: IndexedDB migration for large data, optional Supabase, security review, final checklist.
- Still placeholders: Study Materials, Mock Examinations, Flashcards, AI Tutor, Performance Analytics, Exam History.

## Known issues
- Questions live in localStorage (about 5 MB shared limit) until the IndexedDB move.

## Testing (final review)
- Passed: tsc, production build, 14 logic tests (v1 to v2 migration, validation, question import and dedupe, prompt builder).
- Not done: browser tests of persistence, forms, drag and drop, responsive layout. Nothing for timers, marking, extraction or flashcards because those are not built.
- Dependencies: Next 14.2.35 (latest 14.x). npm audit still flags the Next 14 line and a bundled PostCSS; the fix is Next 16 with React 19, a breaking upgrade not yet attempted.

## Next step
Study Materials with IndexedDB and TXT/DOCX/PPTX extraction (jszip), then ZIP and PDF (pdfjs-dist).
