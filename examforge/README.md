# ExamForge AI

Phase 1 of 5: app shell, dark/light mode, collapsible sidebar, dashboard, modules, settings and data management.

## Status
Working: modules (name, code, description, colour, exam date, progress), dashboard computed from your data, JSON export/import/reset, optional sample data. Everything is stored in your browser's localStorage on that device only.
Also working: Practice Mode, AI-assisted marking, Mock Examinations with marking and history, Study Materials (IndexedDB), Question Bank and Question Generator (manual AI mode, no API key). See PROGRESS.md for what remains.
Not implemented: auth, Supabase, uploads, any AI feature, recording real exam results (Phase 3).

## Setup
```
npm install
npm run dev
```
Node 18.17+. No environment variables are needed yet.

## Deployment
Push to GitHub, import into Vercel (Hobby plan is fine). No paid services or databases are used.

## Roadmap
2 uploads + DB + question generation, 3 mock exams + marking, 4 analytics + flashcards + tutor, 5 security hardening.
