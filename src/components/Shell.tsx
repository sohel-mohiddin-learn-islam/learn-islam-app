import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { themeFor } from "@/lib/theme";
/** Shared dark page frame with a back button and title. */
export default function Shell({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  const [loc] = useLocation();
  const th = themeFor(loc) || "emerald";
  return (
    <div className={`min-h-full text-white th-${th}`} style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-20">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-bold flex-1 shine-text">{title}</h1>{right}
        </div>
        <div className="shine-line mb-4" />
        {children}
      </div>
    </div>
  );
}
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-3 ${className}`}>{children}</div>;
export const Hero = ({ children }: { children: ReactNode }) => <div className="rounded-3xl p-5 mb-4 border border-white/10" style={{ background: "linear-gradient(135deg, rgba(16,185,129,.25), rgba(99,102,241,.18))" }}>{children}</div>;
export const Btn = ({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...p} className={`rounded-2xl py-3 px-4 font-bold text-black disabled:opacity-50 ${p.className || ""}`} style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{children}</button>;
export const inputCls = "w-full bg-white/10 rounded-xl px-3 py-2.5 outline-none placeholder:text-white/40";
