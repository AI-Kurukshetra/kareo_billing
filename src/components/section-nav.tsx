"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppSection } from "@/lib/app-shell";

type SectionNavProps = {
  sections: AppSection[];
};

export function SectionNav({ sections }: SectionNavProps) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {sections.map((section) => {
        const active = pathname === section.href;

        return (
          <Link
            key={section.href}
            href={section.href}
            className={`block rounded-2xl px-4 py-3 transition ${
              active
                ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                : "text-slate-300 hover:bg-white/6 hover:text-white"
            }`}
          >
            <div className="text-sm font-semibold">{section.label}</div>
            <div className={`mt-1 text-xs ${active ? "text-slate-900/75" : "text-slate-400"}`}>
              {section.caption}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
