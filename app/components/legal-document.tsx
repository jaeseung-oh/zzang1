import type { ReactNode } from "react";

export function LegalDocument({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-[#0f172a] sm:px-6 sm:py-12 lg:px-8"><article className="mx-auto max-w-4xl rounded-[1.5rem] border border-[#d7dee8] bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10"><p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9c7b3b]">{eyebrow}</p><h1 className="mt-4 break-keep text-3xl font-black tracking-[-0.035em] text-slate-950 sm:text-4xl">{title}</h1><div className="mt-9 space-y-9 break-keep text-[15px] leading-8 text-slate-700 sm:text-base">{children}</div></article></main>;
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="text-xl font-black tracking-[-0.02em] text-slate-950">{title}</h2><div className="mt-3 space-y-2">{children}</div></section>;
}
