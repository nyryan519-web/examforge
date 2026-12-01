import { LayoutDashboard, BookOpen, FileText, Sparkles, Timer, Layers, Bot, BarChart3, History, Settings, Library, Dumbbell } from "lucide-react";
export const BUILT = new Set(["", "modules", "generator", "question-bank", "materials", "practice", "mock-exams", "history", "settings"]);
export const NAV = [
  { slug: "", label: "Overview", icon: LayoutDashboard, phase: 1 },
  { slug: "modules", label: "My Modules", icon: BookOpen, phase: 1 },
  { slug: "materials", label: "Study Materials", icon: FileText, phase: 2 },
  { slug: "generator", label: "Question Generator", icon: Sparkles, phase: 2 },
  { slug: "question-bank", label: "Question Bank", icon: Library, phase: 2 },
  { slug: "practice", label: "Practice Mode", icon: Dumbbell, phase: 3 },
  { slug: "mock-exams", label: "Mock Examinations", icon: Timer, phase: 3 },
  { slug: "flashcards", label: "Flashcards", icon: Layers, phase: 4 },
  { slug: "tutor", label: "AI Tutor", icon: Bot, phase: 4 },
  { slug: "analytics", label: "Performance Analytics", icon: BarChart3, phase: 4 },
  { slug: "history", label: "Exam History", icon: History, phase: 3 },
  { slug: "settings", label: "Settings", icon: Settings, phase: 5 },
];
