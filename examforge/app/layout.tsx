import "./globals.css";
import type { Metadata } from "next";
import Shell from "@/components/shell";
import { StoreProvider } from "@/lib/store";
export const metadata: Metadata = { title: "ExamForge AI" };
const themeScript = `try{if(localStorage.theme==='dark'||(!localStorage.theme&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><StoreProvider><Shell>{children}</Shell></StoreProvider></body></html>);
}
