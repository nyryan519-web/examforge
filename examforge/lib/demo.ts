// DEMONSTRATION DATA ONLY. Replaced by Supabase queries in Phase 2.
export type Mod = { id: string; code: string; name: string; examDate: string; progress: number };
export const DEMO_MODULES: Mod[] = [
  { id: "1", code: "C386", name: "Network Security", examDate: "2026-12-18", progress: 62 },
  { id: "2", code: "C335", name: "Digital Forensics", examDate: "2026-12-22", progress: 45 },
  { id: "3", code: "C237", name: "Web Application Development", examDate: "2027-01-05", progress: 78 },
];
export const DEMO_SCORES = [
  { exam: "Mock 1", score: 54 }, { exam: "Mock 2", score: 61 }, { exam: "Mock 3", score: 58 },
  { exam: "Mock 4", score: 70 }, { exam: "Mock 5", score: 74 },
];
export const DEMO_TOPICS = {
  strong: ["Access control models", "SQL basics", "Hashing"],
  weak: ["Packet analysis", "Disk imaging", "Session management"],
};
